import { createClient } from "./supabase/client";

export type GoalTask = { id: string; text: string; done: boolean };
export type YearPlanData = { goal: string; achieved: boolean; tasks: GoalTask[] };
export type StoredYearPlan = YearPlanData & { revision: number };

const columns = "goal, achieved, tasks, revision";

function readLegacy(userId: string, year: string): YearPlanData | null {
  const key = `stepfolio.goal.${userId}.${year}`;
  try {
    const goal = (localStorage.getItem(key) ?? "").trim().slice(0, 600);
    const achieved = Boolean(goal && goal === localStorage.getItem(`${key}.completed`));
    let tasks: GoalTask[] = [];
    try {
      const value: unknown = JSON.parse(localStorage.getItem(`${key}.checklist`) ?? "[]");
      if (Array.isArray(value)) {
        tasks = value.filter((item): item is GoalTask =>
          item && typeof item.id === "string" && typeof item.text === "string" &&
          Boolean(item.text.trim()) && typeof item.done === "boolean"
        );
      }
    } catch { /* Keep the saved main goal even if the old checklist is unreadable. */ }
    return goal || tasks.length ? { goal, achieved, tasks } : null;
  } catch {
    return null;
  }
}

export async function loadYearPlan(userId: string, year: string): Promise<StoredYearPlan | null> {
  const table = () => createClient().from("year_plans");
  const read = () => table().select(columns).eq("user_id", userId).eq("year", Number(year)).maybeSingle();
  const existing = await read();
  if (existing.error) throw existing.error;
  if (existing.data) return existing.data;

  const legacy = readLegacy(userId, year);
  if (!legacy) return null;
  const imported = await table().upsert(
    { user_id: userId, year: Number(year), ...legacy },
    { onConflict: "user_id,year", ignoreDuplicates: true },
  );
  if (imported.error) throw imported.error;
  const result = await read();
  if (result.error || !result.data) throw result.error ?? new Error("Import could not be verified");
  return result.data;
}

export async function saveYearPlan(userId: string, year: string, next: YearPlanData, revision: number | null) {
  const table = createClient().from("year_plans");
  const result = revision === null
    ? await table.insert({ user_id: userId, year: Number(year), ...next }).select(columns).single()
    : await table.update({ ...next, revision: revision + 1 })
      .eq("user_id", userId).eq("year", Number(year)).eq("revision", revision)
      .select(columns).maybeSingle();
  if (result.error || !result.data) throw result.error ?? new Error("Year plan changed on another device");
  return result.data as StoredYearPlan;
}
