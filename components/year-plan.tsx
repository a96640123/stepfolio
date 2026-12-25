"use client";

import { useEffect, useRef, useState } from "react";
import { Pin } from "lucide-react";
import type { Activity } from "@/lib/data";
import { GrowthTree } from "./growth-tree";
import { loadYearPlan, saveYearPlan, type GoalTask, type YearPlanData } from "@/lib/year-plans";

const topics = [
  { name: "소프트웨어·로봇", terms: /코딩|앱|로봇|프로그래밍|데이터/, activity: "생활 속 불편 하나를 골라 해결 화면이나 작동 순서를 그려 보세요." },
  { name: "환경·과학", terms: /환경|생태|기후|과학|실험/, activity: "학교 주변 환경을 한 가지 관찰하고, 일주일 동안 같은 기준으로 변화를 기록해 보세요." },
  { name: "디자인·콘텐츠", terms: /디자인|그림|영상|글쓰기|미술/, activity: "같은 메시지를 포스터 두 가지로 표현하고, 친구에게 어떤 쪽이 이해하기 쉬운지 물어보세요." },
  { name: "교육·지역사회", terms: /교육|봉사|돌봄|상담|리더십/, activity: "누군가에게 알려주고 싶은 내용을 한 장으로 정리하고 설명해 보세요." },
];

export function YearPlan({ userId, year, records, children }: {
  userId: string; year: string; records: Activity[]; children?: React.ReactNode;
}) {
  const [tasks, setTasks] = useState<GoalTask[]>([]);
  const [taskText, setTaskText] = useState("");
  const [taskError, setTaskError] = useState(false);
  const [goal, setGoal] = useState("");
  const [saved, setSaved] = useState("");
  const [achieved, setAchieved] = useState(false);
  const [revision, setRevision] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const writeLock = useRef(false);
  const [saveError, setSaveError] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let active = true;
    loadYearPlan(userId, year).then(plan => {
      if (!active) return;
      setGoal(plan?.goal ?? "");
      setSaved(plan?.goal ?? "");
      setTasks(plan?.tasks ?? []);
      setAchieved(plan?.achieved ?? false);
      setRevision(plan?.revision ?? null);
    }).catch(() => { if (active) setLoadError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [userId, year]);

  const checkedCount = tasks.filter(task => task.done).length;

  async function persist(next: YearPlanData) {
    if (loading || loadError || writeLock.current) return false;
    writeLock.current = true;
    setSaving(true);
    try {
      const plan = await saveYearPlan(userId, year, next, revision);
      setRevision(plan.revision);
      setSaved(plan.goal);
      setAchieved(plan.achieved);
      setTasks(plan.tasks);
      setTaskError(false);
      setSaveError(false);
      return true;
    } catch {
      return false;
    } finally {
      writeLock.current = false;
      setSaving(false);
    }
  }

  async function saveTasks(next: GoalTask[]) {
    const ok = await persist({ goal: saved, achieved, tasks: next });
    if (!ok) setTaskError(true);
    return ok;
  }

  const suggestions = topics.map(topic => ({
    ...topic,
    matches: records.filter(r => topic.terms.test([r.title, r.description, r.learning, ...r.tags].join(" "))),
    goalMatch: topic.terms.test(saved),
  })).filter(topic => topic.matches.length || topic.goalMatch)
    .sort((a,b) => Number(b.goalMatch) - Number(a.goalMatch) || b.matches.length - a.matches.length)
    .slice(0, 2);

  const form = <form onSubmit={async event => {
      event.preventDefault();
      const nextGoal = goal.trim();
      if (await persist({ goal: nextGoal, achieved: nextGoal === saved && achieved, tasks })) setEditing(false);
      else setSaveError(true);
    }}>
      <label className={children ? "sr-only" : "block text-lg font-black"} htmlFor="year-goal">{year}년 나의 목표</label>
      <textarea id="year-goal" autoFocus={Boolean(children)} className="field mt-3 min-h-24 text-ink" value={goal}
        onChange={event => { setGoal(event.target.value); setSaveError(false); }} maxLength={600}
        placeholder="예: 관심 있는 진로를 찾아 관련 활동을 한 번 해보기" />
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn-primary" type="submit" disabled={saving}>목표 저장</button>
        {children && <button className="btn-soft" type="button" onClick={() => {
          setGoal(saved);
          setEditing(false);
          setSaveError(false);
        }}>취소</button>}
      </div>
    </form>;

  const checklist = <div className="mt-5 border-t border-current/20 pt-4">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="font-bold">세부 목표 체크리스트</h3>
      <span className="text-sm">{checkedCount}/{tasks.length} 완료</span>
    </div>
    {tasks.length > 0 && <ul className="mt-3 space-y-2">
      {tasks.map(task => <li key={task.id} className="flex items-start justify-between gap-2">
        <label className="flex min-w-0 cursor-pointer items-start gap-2 py-1 text-sm">
          <input type="checkbox" checked={task.done} disabled={saving} className="mt-0.5 size-4 shrink-0 accent-brand-600"
            onChange={() => saveTasks(tasks.map(item => item.id === task.id ? { ...item, done: !item.done } : item))} />
          <span className={task.done ? "break-words line-through opacity-80" : "break-words"}>{task.text}</span>
        </label>
        <button type="button" disabled={saving} aria-label={`${task.text} 삭제`} className="shrink-0 px-1 py-1 text-xs underline"
          onClick={() => saveTasks(tasks.filter(item => item.id !== task.id))}>삭제</button>
      </li>)}
    </ul>}
    <form className="mt-3 flex flex-wrap gap-2" onSubmit={async event => {
      event.preventDefault();
      const text = taskText.trim();
      if (text && await saveTasks([...tasks, { id: crypto.randomUUID(), text, done: false }])) setTaskText("");
    }}>
      <input aria-label="새 세부 목표" className="field min-w-0 flex-1 text-sm text-ink" maxLength={160}
        value={taskText} onChange={event => setTaskText(event.target.value)} placeholder="예: 관심 분야 책 한 권 읽기" />
      <button type="submit" disabled={!taskText.trim() || saving} className="btn-soft text-sm disabled:opacity-50">추가</button>
    </form>
    {taskError && <p role="alert" className="mt-2 text-sm">체크리스트를 저장하지 못했어요. 입력 내용을 확인한 뒤 새로고침해 다시 시도해 주세요.</p>}
  </div>;

  return <div className={children ? "grid gap-5" : "mt-6 grid gap-5 lg:grid-cols-2"}>
    {children ? <section className="grid items-start gap-8 rounded-[2rem] bg-[#315f49] p-7 text-white shadow-card sm:p-10 xl:grid-cols-[1.25fr_1fr]">
      {children}
      <section aria-labelledby="goal-heading" className="min-w-0 rounded-3xl border border-white/20 bg-black/10 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="goal-heading" className="flex items-center gap-2.5 text-xl font-black">
            <Pin size={19} className="shrink-0 rotate-12 text-peach" aria-hidden="true" />
            {year}년 나의 목표
          </h2>
          {!editing && !loading && !loadError && <button className="rounded-xl border border-white/40 px-3 py-2 text-sm font-bold hover:bg-white/10" type="button" onClick={() => {
            setGoal(saved);
            setSaveError(false);
            setEditing(true);
          }}>목표 수정</button>}
        </div>
        {loading ? <p role="status" className="mt-3 text-sm">목표를 불러오는 중이에요…</p> : loadError
          ? <p role="alert" className="mt-3 text-sm">목표를 불러오지 못했어요. 연결을 확인하고 새로고침해 주세요.</p>
          : editing ? form : <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6 text-white/90">{saved || "아직 설정한 목표가 없어요."}</p>}
        {saveError && <p role="alert" className="mt-3 text-sm font-semibold text-red-200">목표를 저장하지 못했어요.</p>}
        {!loading && !loadError && checklist}
      </section>
    </section> : <>
      <div className="card p-6">
        {loading ? <p role="status">목표를 불러오는 중이에요…</p> : loadError
          ? <p role="alert">목표를 불러오지 못했어요. 연결을 확인하고 새로고침해 주세요.</p> : form}
        {saved.trim() && <label className="mt-4 flex w-fit cursor-pointer items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-sm font-bold text-brand-700">
          <input type="checkbox" checked={achieved} disabled={saving || goal.trim() !== saved}
            onChange={async event => {
              if (!await persist({ goal: saved, achieved: event.target.checked, tasks })) setSaveError(true);
            }} className="size-4 accent-brand-700" />
          달성 완료
        </label>}
        {saveError && <p role="alert" className="mt-2 text-sm text-red-800">목표를 저장하지 못했어요.</p>}
        {!loading && !loadError && checklist}
      </div>
    </>}
    <section className="card p-6">
      <h2 className="text-lg font-black">진로 탐색 도우미</h2>
      <p className="mt-2 text-sm">기록과 목표에 나온 단어를 바탕으로 탐색할 분야를 제안해요.</p>
      {!suggestions.length && <p className="mt-4 text-sm">관심 있는 활동이나 목표를 남겨보세요. 우선 기억에 남는 활동 한 가지와 좋았던 이유를 적어보는 것도 좋아요.</p>}
      {suggestions.map(topic => <article key={topic.name} className="mt-4 rounded-2xl bg-brand-50 p-4 text-sm">
        <h3 className="font-bold">{topic.name}</h3>
        <p className="mt-1">{[topic.goalMatch ? "저장한 목표와 관련 있어요" : "", topic.matches.length ? `관련 활동 ${topic.matches.length}개 · ${topic.matches[0].title}` : ""].filter(Boolean).join(" / ")}</p>
        <p className="mt-2">{topic.activity}</p>
      </article>)}
      <div className="mt-4 flex flex-wrap gap-4 text-sm font-bold text-brand-700">
        <a href="https://info.career.go.kr/cloud/w/job/list" target="_blank" rel="noreferrer">커리어넷 직업백과</a>
        <a href="https://www.nlcy.go.kr/NLCY/contents/C10505000000.do" target="_blank" rel="noreferrer">청소년 진로 도서 목록</a>
      </div>
    </section>
    {!children && <GrowthTree year={year} count={records.length} checkedCount={checkedCount} achieved={achieved} />}
  </div>;
}
