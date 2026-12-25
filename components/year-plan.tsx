"use client";

import { useEffect, useState } from "react";
import type { Activity } from "@/lib/data";

const topics = [
  { name: "소프트웨어·로봇", terms: /코딩|앱|로봇|프로그래밍|데이터/, activity: "생활 속 불편 하나를 골라 해결 화면이나 작동 순서를 그려 보세요." },
  { name: "환경·과학", terms: /환경|생태|기후|과학|실험/, activity: "학교 주변 환경을 한 가지 관찰하고, 일주일 동안 같은 기준으로 변화를 기록해 보세요." },
  { name: "디자인·콘텐츠", terms: /디자인|그림|영상|글쓰기|미술/, activity: "같은 메시지를 포스터 두 가지로 표현하고, 친구에게 어떤 쪽이 이해하기 쉬운지 물어보세요." },
  { name: "교육·지역사회", terms: /교육|봉사|돌봄|상담|리더십/, activity: "누군가에게 알려주고 싶은 내용을 한 장으로 정리하고 설명해 보세요." },
];

export function YearPlan({ userId, year, records }: { userId: string; year: string; records: Activity[] }) {
  const key = `stepfolio.goal.${userId}.${year}`;
  const [goal, setGoal] = useState("");
  const [saved, setSaved] = useState("");
  const [status, setStatus] = useState("");

  useEffect(() => {
    const value = localStorage.getItem(key) ?? "";
    setGoal(value);
    setSaved(value);
  }, [key]);

  const suggestions = topics.map(topic => ({
    ...topic,
    matches: records.filter(r => topic.terms.test([r.title, r.description, r.learning, ...r.tags].join(" "))),
    goalMatch: topic.terms.test(saved),
  })).filter(topic => topic.matches.length || topic.goalMatch)
    .sort((a,b) => Number(b.goalMatch) - Number(a.goalMatch) || b.matches.length - a.matches.length)
    .slice(0, 2);

  return <div className="mt-6 grid gap-5 lg:grid-cols-2">
    <form className="card p-6" onSubmit={event => {
      event.preventDefault();
      try {
        localStorage.setItem(key, goal.trim());
        setSaved(goal.trim());
        setStatus("이 브라우저에 목표를 저장했어요.");
      } catch { setStatus("목표를 저장하지 못했어요."); }
    }}>
      <label className="block text-lg font-black" htmlFor="year-goal">{year}년 나의 목표</label>
      <textarea id="year-goal" className="field mt-3 min-h-24" value={goal}
        onChange={event => { setGoal(event.target.value); setStatus(""); }} maxLength={600}
        placeholder="예: 관심 있는 진로를 찾아 관련 활동을 한 번 해보기" />
      <button className="btn-primary mt-3" type="submit">목표 저장</button>
      <p role="status" className="mt-2 text-sm">{status}</p>
    </form>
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
  </div>;
}
