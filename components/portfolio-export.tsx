"use client";

import { useEffect, useState } from "react";
import type { Activity } from "@/lib/data";
import { categoryLabel, downloadPowerPoint, downloadWord, fields, preparePhotos, type Photo } from "@/lib/portfolio-export";
import { loadActivityPhotos } from "@/lib/activity-photos";
import type { PortfolioRecord } from "@/lib/portfolio-export";
import { listPrivatePortfolios, readPortfolioExtras, savePrivatePortfolio, type DraftPhoto, type PrivatePortfolio } from "@/lib/private-portfolios";

export function PortfolioExport({ activities, name, userId }: { activities: Activity[]; name: string; userId: string }) {
  const [selected, setSelected] = useState<string[]>([]);
  const [photos, setPhotos] = useState<Record<string, DraftPhoto[]>>({});
  const [saved, setSaved] = useState<PrivatePortfolio[]>([]);
  const [current, setCurrent] = useState<PrivatePortfolio | null>(null);
  const [listError, setListError] = useState(false);
  const [listed, setListed] = useState(false);
  const [notice, setNotice] = useState("");
  const [title, setTitle] = useState("나의 성장 이야기");
  const [preview, setPreview] = useState<PortfolioRecord[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const records = activities.filter(r => selected.includes(r.id)).map(r => ({ ...r, photos: photos[r.id] ?? [] }));
  const heading = title.trim() || "나의 성장 이야기";

  useEffect(() => {
    let active = true;
    listPrivatePortfolios(userId).then(items => {
      if (active) setSaved(items);
    }).catch(() => {
      if (active) setListError(true);
    }).finally(() => {
      if (active) setListed(true);
    });
    return () => { active = false; };
  }, [userId]);

  async function openSaved(item: PrivatePortfolio) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const extras = await readPortfolioExtras(userId, item);
      setCurrent(item);
      setTitle(item.title);
      setSelected(item.record_ids);
      setPhotos(extras);
      if (item.record_ids.some(id => !activities.some(record => record.id === id))) {
        setNotice("일부 원본 기록을 찾을 수 없어 현재 남아 있는 기록만 표시했어요.");
      }
    } catch {
      setError("포트폴리오를 열지 못했어요. 다시 시도해 주세요.");
    } finally { setBusy(false); }
  }

  async function saveDraft() {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const item = await savePrivatePortfolio(userId, current, heading, records.map(record => record.id), photos);
      setCurrent(item);
      setSaved(items => [item, ...items.filter(other => other.id !== item.id)]);
      setPhotos(Object.fromEntries(Object.entries(item.extra_photos).map(([id, stored]) => [
        id, stored.map((photo, index) => ({ ...photo, url: photos[id][index].url })),
      ])));
      setNotice("내 비공개 포트폴리오에 저장했어요.");
    } catch {
      setError("포트폴리오를 저장하지 못했어요. 다른 기기에서 수정했다면 새로고침 후 다시 열어 주세요.");
    } finally { setBusy(false); }
  }

  async function attach(id: string, files: File[]) {
    if (!files.length) return;
    setBusy(true);
    setError("");
    try {
      if (files.length + (photos[id]?.length ?? 0) > 8) throw new Error("기록당 사진을 8장까지 넣을 수 있어요.");
      const images = await preparePhotos(files);
      setPhotos(current => ({ ...current, [id]: [...(current[id] ?? []), ...images] }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "사진을 열지 못했어요.");
    } finally { setBusy(false); }
  }

  async function download(format: "docx" | "pptx" | "preview") {
    setBusy(true);
    setError("");
    try {
      const withPhotos: PortfolioRecord[] = [];
      for (const record of records) {
        const stored = await loadActivityPhotos(userId, record.id);
        withPhotos.push({ ...record, photos: [...stored, ...record.photos] });
      }
      if (format === "preview") setPreview(withPhotos);
      else await (format === "docx" ? downloadWord : downloadPowerPoint)(heading, name, withPhotos);
    } catch (e) {
      setError(e instanceof Error ? e.message : "파일을 만들지 못했어요. 다시 시도해 주세요.");
    } finally { setBusy(false); }
  }

  return <div className="grid gap-6 xl:grid-cols-[1fr_.85fr]">
    <section className="card p-5 xl:col-span-2" aria-label="내 비공개 포트폴리오">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-black">내 비공개 포트폴리오</h2>
        <button type="button" className="btn-soft" disabled={busy} onClick={() => {
          setCurrent(null); setSelected([]); setPhotos({}); setTitle("나의 성장 이야기"); setNotice(""); setError("");
        }}>새로 만들기</button>
      </div>
      {!listed && <p className="mt-3 text-sm">저장한 포트폴리오를 불러오는 중이에요…</p>}
      {listError && <p role="alert" className="mt-3 text-sm text-red-700">저장 목록을 불러오지 못했어요. Supabase 설정을 확인하고 다시 열어 주세요.</p>}
      {listed && !listError && !saved.length && <p className="mt-3 text-sm">아직 저장한 포트폴리오가 없어요.</p>}
      {saved.length > 0 && <ul className="mt-3 flex flex-wrap gap-2">{saved.map(item => <li key={item.id}>
        <button type="button" disabled={busy} aria-pressed={current?.id === item.id} className="btn-soft break-words"
          onClick={() => void openSaved(item)}>{item.title} <span className="text-xs">열기</span></button>
      </li>)}</ul>}
    </section>
    <section>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <b>{records.length}개 선택됨</b>
        <div className="flex gap-4 text-sm font-bold text-brand-700">
          <button type="button" disabled={busy} onClick={() => setSelected(activities.map(r => r.id))}>전체 선택</button>
          <button type="button" disabled={busy} onClick={() => setSelected([])}>전체 해제</button>
        </div>
      </div>
      {!activities.length && <p className="card p-6">내보낼 활동 기록이 아직 없어요.</p>}
      <div className="space-y-3">{activities.map(record => {
        const checked = selected.includes(record.id);
        return <article key={record.id} className={`card p-4 ${checked ? "ring-2 ring-brand-500" : ""}`}>
          <label className="flex cursor-pointer items-center gap-4">
            <input type="checkbox" checked={checked} disabled={busy} className="size-5 shrink-0 accent-brand-700"
              onChange={event => setSelected(ids => event.target.checked ? [...ids, record.id] : ids.filter(id => id !== record.id))} />
            <span className="min-w-0">
              <span className="block text-xs font-bold text-brand-700">{categoryLabel(record)} / {record.date}</span>
              <span className="block break-words font-bold">{record.title}</span>
            </span>
          </label>
          {checked && <div className="ml-9 mt-3">
            <label className="block text-sm font-semibold">내보낼 사진 추가
              <input type="file" multiple accept="image/jpeg,image/png,image/webp" disabled={busy} className="mt-1 block w-full text-xs"
                onChange={event => { const files = Array.from(event.target.files ?? []); event.target.value = ""; void attach(record.id, files); }} />
            </label>
            <div className="mt-2 flex flex-wrap gap-2">{(photos[record.id] ?? []).map((photo, index) => <figure key={index}>
              <img src={photo.url} alt={`첨부 사진 ${index + 1}`} className="h-16 w-20 rounded-lg object-cover" />
              <button type="button" disabled={busy} className="text-xs text-brand-700" aria-label={`사진 ${index + 1} 삭제`}
                onClick={() => setPhotos(current => ({ ...current, [record.id]: current[record.id].filter((_, i) => i !== index) }))}>삭제</button>
            </figure>)}</div>
          </div>}
        </article>;
      })}</div>
    </section>
    <section className="card h-fit overflow-hidden xl:sticky xl:top-8">
      <div className="bg-[#254839] p-7 text-white">
        <label htmlFor="portfolio-title" className="text-sm font-bold text-peach">포트폴리오 제목</label>
        <input id="portfolio-title" className="mt-2 w-full rounded-lg bg-white/10 p-2 text-xl font-black"
          maxLength={80} disabled={busy} value={title} onChange={event => setTitle(event.target.value)} />
        <p className="mt-3 text-sm text-white/80">{name}</p>
      </div>
      <div className="space-y-4 p-6">
        <h2 className="font-black">포함된 기록</h2>
        {records.length ? <ul className="space-y-2 text-sm">{records.map(r =>
          <li key={r.id} className="break-words border-b pb-2">{r.title} <span className="text-black/55">({r.date}{r.photos.length ? `, 사진 ${r.photos.length}장` : ""})</span></li>
        )}</ul> : <p className="text-sm">왼쪽에서 내보낼 기록에 체크해 주세요.</p>}
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary disabled:opacity-40" disabled={!records.length || busy || !listed || listError}
            onClick={() => void saveDraft()}>{current ? "수정 저장" : "비공개로 저장"}</button>
          <button className="btn-soft disabled:opacity-40" disabled={!records.length || busy} onClick={() => void download("preview")}>미리보기</button>
          <button className="btn-primary disabled:opacity-40" disabled={!records.length || busy} onClick={() => void download("docx")}>Word</button>
          <button className="btn-primary disabled:opacity-40" disabled={!records.length || busy} onClick={() => void download("pptx")}>PowerPoint</button>
          <button className="btn-primary disabled:opacity-40" disabled={!records.length || busy} onClick={() => void download("preview")}>PDF</button>
        </div>
        <p className="text-xs text-black/60">기록에 저장된 사진도 자동으로 포함돼요. Word와 PowerPoint에서 내용과 사진을 편집할 수 있어요.</p>
        {busy && <p role="status" className="text-sm">처리 중이에요…</p>}
        {notice && <p role="status" className="text-sm text-brand-700">{notice}</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </div>
    </section>
    {preview && <div className="fixed inset-0 z-50 overflow-auto bg-cream p-4 sm:p-8" role="dialog" aria-modal="true" aria-label="포트폴리오 미리보기">
      <div className="mx-auto mb-4 flex max-w-4xl flex-wrap items-center gap-3 print:hidden">
        <button className="btn-soft" onClick={() => setPreview(null)}>닫기</button>
        <button className="btn-primary" onClick={() => window.print()}>인쇄 / PDF 저장</button>
        <span className="text-sm">인쇄 창의 대상에서 ‘PDF로 저장’을 선택하세요.</span>
      </div>
      <article id="portfolio-print" className="mx-auto max-w-4xl bg-white p-6 text-ink sm:p-10">
        <header className="mb-8 border-b pb-5">
          <h1 className="break-words text-3xl font-black">{heading}</h1><p className="mt-2">{name}</p>
        </header>
        {preview.map(r => <section key={r.id} className="mb-8 border-b pb-6">
          <p className="text-sm font-semibold text-brand-700">{r.date} / {categoryLabel(r)}</p>
          <h2 className="mb-4 mt-1 break-words text-xl font-black">{r.title}</h2>
          <dl className="space-y-3">{fields(r).map(([label, value]) => <div key={label}>
            <dt className="font-bold">{label}</dt><dd className="whitespace-pre-wrap break-words">{value}</dd>
          </div>)}</dl>
          <div className="mt-4 grid grid-cols-2 gap-3">{r.photos.map((photo, i) =>
            <img key={i} src={photo.url} alt={`${r.title} 사진 ${i + 1}`} className="max-h-64 w-full object-contain" />
          )}</div>
        </section>)}
      </article>
    </div>}
  </div>;
}
