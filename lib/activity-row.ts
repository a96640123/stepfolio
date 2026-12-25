import type { Activity, Category } from "./data";

type ActivityRow = {
  id: string;
  title: string;
  activity_date: string;
  category: Category;
  description: string | null;
  role: string | null;
  learning: string | null;
  memorable_moment: string | null;
  next_step: string | null;
};

export function toActivity(row: ActivityRow): Activity {
  return {
    id: row.id,
    title: row.title,
    date: row.activity_date,
    category: row.category,
    description: row.description ?? undefined,
    role: row.role ?? undefined,
    learning: row.learning ?? undefined,
    memorable: row.memorable_moment ?? undefined,
    nextStep: row.next_step ?? undefined,
    tags: [],
    color: "#dcecdf",
  };
}
