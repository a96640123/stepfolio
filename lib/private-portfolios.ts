import { createClient } from "./supabase/client";
import type { Photo } from "./portfolio-export";

type StoredPhoto = { path: string; width: number; height: number };
export type DraftPhoto = Photo & { path?: string };
export type PrivatePortfolio = {
  id: string; title: string; record_ids: string[];
  extra_photos: Record<string, StoredPhoto[]>; revision: number;
};

const columns = "id,title,record_ids,extra_photos,revision";

export async function listPrivatePortfolios(userId: string) {
  const { data, error } = await createClient().from("private_portfolios")
    .select(columns).eq("user_id", userId).order("updated_at", { ascending: false });
  if (error) throw error;
  return data as PrivatePortfolio[];
}

export async function readPortfolioExtras(userId: string, portfolio: PrivatePortfolio) {
  const bucket = createClient().storage.from("activity-photos");
  const prefix = `${userId}/portfolios/${portfolio.id}/`;
  const entries = await Promise.all(Object.entries(portfolio.extra_photos).map(async ([id, items]) => {
    const photos = await Promise.all(items.map(async item => {
      if (!item.path.startsWith(prefix)) throw new Error("사진을 불러올 권한이 없어요.");
      const { data, error } = await bucket.download(item.path);
      if (error || !data) throw new Error("저장한 포트폴리오 사진을 불러오지 못했어요.");
      const url = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(new Blob([data], { type: "image/jpeg" }));
      });
      return { ...item, url };
    }));
    return [id, photos] as const;
  }));
  return Object.fromEntries(entries);
}

export async function savePrivatePortfolio(userId: string, current: PrivatePortfolio | null,
  title: string, recordIds: string[], photos: Record<string, DraftPhoto[]>) {
  const client = createClient();
  const bucket = client.storage.from("activity-photos");
  const id = current?.id ?? crypto.randomUUID();
  const prefix = `${userId}/portfolios/${id}/`;
  const uploaded: string[] = [];
  const extra_photos: Record<string, StoredPhoto[]> = {};
  try {
    for (const recordId of recordIds) {
      for (const photo of photos[recordId] ?? []) {
        let path = photo.path;
        if (!path?.startsWith(prefix)) {
          path = `${prefix}${crypto.randomUUID()}.jpg`;
          const bytes = Uint8Array.from(atob(photo.url.split(",")[1]), c => c.charCodeAt(0));
          const { error } = await bucket.upload(path, bytes, { contentType: "image/jpeg" });
          if (error) throw error;
          uploaded.push(path);
        }
        (extra_photos[recordId] ??= []).push({ path, width: photo.width, height: photo.height });
      }
    }
    const table = client.from("private_portfolios");
    const fields = { title, record_ids: recordIds, extra_photos, updated_at: new Date().toISOString() };
    const result = current
      ? await table.update({ ...fields, revision: current.revision + 1 }).eq("id", id)
        .eq("user_id", userId).eq("revision", current.revision).select(columns).maybeSingle()
      : await table.insert({ ...fields, id, user_id: userId }).select(columns).single();
    if (result.error || !result.data) throw result.error ?? new Error("다른 기기에서 수정했어요. 다시 열어 주세요.");
    const kept = new Set(Object.values(extra_photos).flat().map(photo => photo.path));
    const obsolete = Object.values(current?.extra_photos ?? {}).flat().map(photo => photo.path)
      .filter(path => path.startsWith(prefix) && !kept.has(path));
    if (obsolete.length) void bucket.remove(obsolete);
    return result.data as PrivatePortfolio;
  } catch (error) {
    if (uploaded.length) await bucket.remove(uploaded);
    throw error;
  }
}
