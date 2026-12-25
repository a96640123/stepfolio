import { createClient } from "./supabase/client";
import { preparePhotos } from "./portfolio-export";

const bucket = () => createClient().storage.from("activity-photos");

export async function uploadActivityPhotos(user: string, id: string, files: File[]) {
  if (files.length > 8) throw new Error("사진은 8장까지 저장할 수 있어요.");
  const photos = await preparePhotos(files);
  const uploaded: string[] = [];
  try {
    for (const [index, photo] of photos.entries()) {
      const path = `${user}/${id}/${index + 1}.jpg`;
      const bytes = Uint8Array.from(atob(photo.url.split(",")[1]), c => c.charCodeAt(0));
      const { error } = await bucket().upload(path, bytes, { contentType: "image/jpeg" });
      if (error) throw new Error("사진을 저장하지 못했어요. Storage 설정을 확인해 주세요.");
      uploaded.push(path);
    }
    return uploaded;
  } catch (error) {
    await removeActivityPhotos(uploaded);
    throw error;
  }
}

export async function removeActivityPhotos(paths: string[]) {
  if (paths.length) await bucket().remove(paths);
}

export async function loadActivityPhotos(user: string, id: string) {
  const folder = `${user}/${id}`;
  const { data, error } = await bucket().list(folder, { limit: 8, sortBy: { column: "name", order: "asc" } });
  if (error) throw new Error("저장된 사진을 불러오지 못했어요. Storage 설정을 확인해 주세요.");
  const files = await Promise.all(data.filter(item => /^\d+\.jpg$/.test(item.name)).map(async item => {
    const { data: blob, error } = await bucket().download(`${folder}/${item.name}`);
    if (error || !blob) throw new Error("저장된 사진을 불러오지 못했어요.");
    return new File([blob], item.name, { type: "image/jpeg" });
  }));
  return preparePhotos(files);
}
