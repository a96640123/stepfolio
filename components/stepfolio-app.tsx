"use client";
import {useEffect,useMemo,useState} from "react";
import {Activity,Category,categories} from "@/lib/data";
import {createClient} from "@/lib/supabase/client";
import {toActivity} from "@/lib/activity-row";
import {YearPlan} from "./year-plan";
import {PortfolioExport} from "./portfolio-export";
import {uploadActivityPhotos, removeActivityPhotos} from "@/lib/activity-photos";

type Profile = { display_name: string; bio: string | null };
import {BookOpen,CalendarDays,ChevronRight,Clock3,Compass,FolderHeart,Home,Image as ImageIcon,Menu,Plus,Search,Settings,Sparkles,TrendingUp,X,Check,ArrowLeft,Upload,LayoutGrid,List,Lock,Share2} from "lucide-react";

type Page="home"|"record"|"timeline"|"reading"|"growth"|"portfolio"|"settings";
const nav=[{id:"home",label:"홈",icon:Home},{id:"timeline",label:"나의 기록",icon:CalendarDays},{id:"reading",label:"독서 기록",icon:BookOpen},{id:"growth",label:"나의 성장",icon:TrendingUp},{id:"portfolio",label:"포트폴리오",icon:FolderHeart}] as const;
const fmt=(d:string)=>new Intl.DateTimeFormat("ko-KR",{month:"long",day:"numeric"}).format(new Date(d));
const cat=(id:Category)=>categories.find(c=>c.id===id)!;

export default function StepfolioApp({userId, profile, initialRecords, loadFailed}:{userId:string;profile:Profile|null;initialRecords:Activity[];loadFailed:boolean}){
 const [page,setPage]=useState<Page>("home"),[open,setOpen]=useState(false),[activities,setActivities]=useState<Activity[]>(initialRecords);
 const [currentProfile,setProfile]=useState(profile);
 const [readingEntry,setReadingEntry]=useState(false);
 const name=currentProfile?.display_name ?? "나";
 const [today,setToday]=useState(()=>new Date());
 useEffect(()=>{const timer=setInterval(()=>setToday(new Date()),30000);return()=>clearInterval(timer)},[]);
 const currentYear=new Intl.DateTimeFormat("en",{year:"numeric",timeZone:"Asia/Seoul"}).format(today);
 const [selectedYear,setYear]=useState("");
 const year=selectedYear||currentYear;
 const annualRecords=activities.filter(record=>record.date.slice(0,4)===year);
 const tagKey=`stepfolio.tags.${userId}`;
 useEffect(()=>{
   try {
     const tags = JSON.parse(localStorage.getItem(tagKey) ?? "{}");
     setActivities(records=>records.map(record=>({...record,tags:tags[record.id] ?? []})));
   } catch {}
 },[tagKey]);
 async function saveActivity(activity: Activity, files: File[]) {
   const paths=await uploadActivityPhotos(userId,activity.id,files);
   let data, error;
   try {
   ({data,error}=await createClient().from("activities").insert({
     id:activity.id, user_id:userId, title:activity.title, activity_date:activity.date,
     category:activity.category, description:activity.description,
     role:activity.role, learning:activity.learning,
   }).select().single());
   if(error || !data) throw new Error("활동을 저장하지 못했어요. 다시 시도해 주세요.");
   } catch(error) { await removeActivityPhotos(paths); throw error; }
   const record={...toActivity(data),tags:activity.tags};
   try {
     const tags=JSON.parse(localStorage.getItem(tagKey) ?? "{}");
     localStorage.setItem(tagKey,JSON.stringify({...tags,[record.id]:record.tags}));
   } catch {}
   setActivities(previous=>[record,...previous].sort((a,b)=>b.date.localeCompare(a.date)));
   go(activity.category==="reading"?"reading":"home");
 }
 const go=(p:Page, fromReading=false)=>{setReadingEntry(p==="record"&&fromReading);setPage(p);setOpen(false);scrollTo(0,0)};
 return <div className="min-h-screen lg:flex"><aside className={`${open?"translate-x-0":"-translate-x-full"} fixed inset-y-0 left-0 z-40 w-72 bg-[#193329] p-6 text-white transition lg:sticky lg:top-0 lg:h-screen lg:translate-x-0`}><button className="absolute right-5 top-5 lg:hidden" onClick={()=>setOpen(false)} aria-label="메뉴 닫기"><X/></button><Logo/><div className="mt-12 rounded-3xl bg-white/10 p-4"><div className="flex items-center gap-3"><div className="grid size-11 place-items-center rounded-full bg-peach text-xl">🌱</div><div><button onClick={()=>go("settings")} className="font-bold hover:underline" aria-label="이름 또는 별칭 설정">{name}</button><p className="text-xs text-white/60">새싹 탐험가 · Lv. 3</p></div></div><div className="mt-4 h-1.5 rounded-full bg-white/10"><div className="h-full w-2/3 rounded-full bg-peach"/></div></div><nav className="mt-8 space-y-2">{nav.map(n=><button key={n.id} onClick={()=>go(n.id)} className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left font-semibold ${page===n.id?"bg-white text-[#193329]":"text-white/70 hover:bg-white/10 hover:text-white"}`}><n.icon size={20}/>{n.label}</button>)}</nav><button onClick={()=>go("settings")} className="absolute bottom-7 left-6 flex items-center gap-3 text-white/60"><Settings size={20}/> 설정</button><form action="/auth/signout" method="post" className="mt-4 px-4"><button type="submit" className="text-sm font-bold text-white/80">로그아웃</button></form></aside>{open&&<button className="fixed inset-0 z-30 bg-black/30 lg:hidden" onClick={()=>setOpen(false)}/>}<main className="min-w-0 flex-1"><header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-black/5 bg-cream/90 px-5 backdrop-blur lg:hidden"><button onClick={()=>setOpen(true)} aria-label="메뉴 열기"><Menu/></button><span className="font-black tracking-tight">STEP<span className="text-brand-600">FOLIO</span></span><button onClick={()=>go("record")} className="grid size-9 place-items-center rounded-full bg-brand-600 text-white"><Plus size={18}/></button></header>{loadFailed&&<p role="alert" className="px-5 pt-4 text-sm text-red-700">일부 데이터를 불러오지 못했어요. 새로고침해 주세요.</p>}{(page==="home"||page==="timeline"||page==="growth")&&<div className="mx-auto max-w-7xl px-5 pt-6 sm:px-8 lg:px-12"><label className="flex flex-wrap items-center gap-3 text-sm font-bold">기록 연도<input type="number" min={1900} max={2200} defaultValue={year} key={year} onBlur={event=>{const value=event.target.valueAsNumber;if(Number.isInteger(value)&&value>=1900&&value<=2200)setYear(String(value));else event.target.value=year}} className="field w-28"/></label>{page==="growth"&&<YearPlan key={year} userId={userId} year={year} records={annualRecords}/>}</div>}{page==="home"&&<Dashboard userId={userId} year={year} activities={annualRecords} go={go} name={name} today={today}/>} {page==="record"&&<QuickRecord onCancel={()=>go(readingEntry?"reading":"home")} reading={readingEntry} draftKey={`stepfolio.draft.${userId}.${readingEntry?"reading":"activity"}`} onSave={saveActivity}/>}{page==="timeline"&&<Timeline activities={annualRecords} go={go}/>} {page==="reading"&&<Reading records={activities.filter(record=>record.category==="reading")} onAdd={()=>go("record",true)}/>}{page==="growth"&&<Growth activities={annualRecords}/>} {page==="portfolio"&&<Portfolio activities={activities} name={name} userId={userId}/>} {page==="settings"&&<SettingsPage userId={userId} profile={currentProfile} onSave={setProfile}/>}<MobileNav page={page} go={go}/></main></div>
}
function Logo(){return <div className="flex items-center gap-2 text-xl font-black tracking-tight"><span className="grid size-9 place-items-center rounded-xl bg-peach text-[#193329]"><Sparkles size={19}/></span>STEPFOLIO</div>}
function Shell({eyebrow,title,children,action}:{eyebrow?:string;title:string;children:React.ReactNode;action?:React.ReactNode}){return <div className="mx-auto max-w-7xl px-5 pb-28 pt-8 sm:px-8 lg:px-12 lg:pb-12 lg:pt-12"><div className="mb-8 flex items-end justify-between gap-4"><div>{eyebrow&&<p className="mb-2 text-sm font-bold text-brand-600">{eyebrow}</p>}<h1 className="text-2xl font-black tracking-tight sm:text-3xl">{title}</h1></div>{action}</div>{children}</div>}
function Dashboard({activities,go,name,today,userId,year}:{userId:string;year:string;today:Date;name:string;activities:Activity[];go:(p:Page)=>void}){return <Shell eyebrow={new Intl.DateTimeFormat("ko-KR",{dateStyle:"full",timeZone:"Asia/Seoul"}).format(today)} title={name==="나"?"새로운 발자국을 남겨볼까요?":`${name}님의 새로운 발자국을 남겨볼까요?`} action={<button className="hidden items-center gap-2 text-sm font-bold text-brand-700 sm:flex"><span className="grid size-9 place-items-center rounded-full bg-white">🔔</span></button>}><YearPlan key={year} userId={userId} year={year} records={activities}><div className="max-w-xl min-w-0"><span className="pill bg-white/10">1분이면 충분해요</span><h2 className="mt-5 text-2xl font-black sm:text-3xl">오늘의 작은 경험도<br/>내일의 멋진 이야기가 돼요.</h2><p className="mt-3 text-sm leading-6 text-white/70">완벽하게 쓰지 않아도 괜찮아요. 기억하고 싶은 한 문장부터 시작해 보세요.</p><button onClick={()=>go("record")} className="mt-7 inline-flex items-center gap-2 rounded-2xl bg-peach px-5 py-3.5 font-black text-[#193329] shadow-lg"><Plus size={20}/> 오늘의 발자국 남기기</button></div></YearPlan><div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat icon={<Clock3/>} n={String(activities.filter(a=>a.date.startsWith(today.toLocaleDateString("sv-SE",{timeZone:"Asia/Seoul"}).slice(0,7))).length)} label="이번 달 기록" color="bg-[#e4eee6]"/><Stat icon={<BookOpen/>} n="3" label="올해 읽은 책" color="bg-[#f7e4d5]"/><Stat icon={<ImageIcon/>} n="12" label="소중한 사진" color="bg-[#dfe8f4]"/><Stat icon={<TrendingUp/>} n="8주" label="꾸준한 기록" color="bg-[#ece5f4]"/></div><div className="mt-10 grid gap-7 xl:grid-cols-[1.45fr_.8fr]"><section><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-black">최근 발자국</h2><button onClick={()=>go("timeline")} className="flex items-center text-sm font-bold text-brand-700">전체 보기 <ChevronRight size={16}/></button></div><div className="space-y-3">{!activities.length&&<Empty icon="🌱" title="아직 기록이 없어요" text="오늘의 작은 일부터 남겨 보세요."/>}{activities.slice(0,3).map(a=><ActivityCard key={a.id} a={a}/>)}</div></section><section className="card p-6"><div className="flex items-center justify-between"><h2 className="text-lg font-black">요즘 나의 관심사</h2><Compass className="text-brand-600"/></div><div className="mt-6 flex flex-wrap gap-2">{[...new Set(activities.flatMap(record=>record.tags))].slice(0,5).map((t,i)=><span key={t} className={`pill ${i<2?"bg-brand-100 text-brand-700":"bg-black/5 text-black/60"}`}>#{t}</span>)}</div><div className="mt-7 rounded-2xl bg-cream p-4 text-sm leading-6 text-black/60"><b className="text-ink">이번 달 발견 ✨</b><br/>기록과 목표를 남기면 진로 탐색 도우미가 관련 분야를 제안해요.</div><button onClick={()=>go("growth")} className="mt-4 w-full text-sm font-bold text-brand-700">성장 리포트 보기 →</button></section></div></Shell>}
function Stat({icon,n,label,color}:{icon:React.ReactNode;n:string;label:string;color:string}){return <div className="card flex items-center gap-3 p-4 sm:p-5"><span className={`grid size-10 shrink-0 place-items-center rounded-2xl ${color} [&>svg]:size-5`}>{icon}</span><div><b className="text-xl">{n}</b><p className="text-xs text-black/45 sm:text-sm">{label}</p></div></div>}
function ActivityCard({a,select,selected}:{a:Activity;select?:()=>void;selected?:boolean}){const c=cat(a.category);return <button onClick={select} className={`card flex w-full items-center gap-4 p-4 text-left transition hover:-translate-y-0.5 ${selected?"ring-2 ring-brand-500":""}`}><span style={{background:a.color}} className="grid size-14 shrink-0 place-items-center rounded-2xl text-2xl">{c.emoji}</span><div className="min-w-0 flex-1"><div className="flex items-center gap-2 text-xs text-black/40"><span className="font-bold text-brand-700">{c.label}</span><span>·</span><span>{fmt(a.date)}</span></div><h3 className="mt-1 truncate font-bold">{a.title}</h3><div className="mt-2 hidden gap-1.5 sm:flex">{a.tags.slice(0,3).map(t=><span className="pill bg-black/[.04] text-black/50" key={t}>#{t}</span>)}</div></div>{selected!==undefined?<span className={`grid size-6 place-items-center rounded-full ${selected?"bg-brand-600 text-white":"border-2 border-black/10"}`}>{selected&&<Check size={14}/>}</span>:<ChevronRight className="text-black/20" size={18}/>}</button>}
function QuickRecord({onCancel,onSave,draftKey,reading}:{onCancel:()=>void;onSave:(a:Activity,files:File[])=>Promise<void>;draftKey:string;reading:boolean}){
 const [saving,setSaving]=useState(false),[error,setError]=useState("");
 const [files,setFiles]=useState<File[]>([]);
 const today=new Date().toISOString().slice(0,10);const [title,setTitle]=useState(""),[category,setCategory]=useState<Category>(reading?"reading":"school"),[date,setDate]=useState(today),[more,setMore]=useState(false),[description,setDescription]=useState(""),[role,setRole]=useState(""),[learning,setLearning]=useState(""),[tags,setTags]=useState("");useEffect(()=>{const d=localStorage.getItem(draftKey);if(d)try{const x=JSON.parse(d);setTitle(x.title||"");setDescription(x.description||"");setRole(x.role||"");setLearning(x.learning||"");setTags(x.tags||"")}catch{}},[]);useEffect(()=>{const t=setTimeout(()=>localStorage.setItem(draftKey,JSON.stringify({title,description,role,learning,tags})),400);return()=>clearTimeout(t)},[title,description,role,learning,tags]);const save=async()=>{if(!title.trim()||!date||saving)return;setSaving(true);setError("");try{await onSave({id:crypto.randomUUID(),title:title.trim(),date,category,description,role,learning,tags:tags.split(",").map(x=>x.trim()).filter(Boolean),color:"#dcecdf"},files);try{localStorage.removeItem(draftKey)}catch{}}catch(e){setError(e instanceof Error?e.message:"저장에 실패했어요.")}finally{setSaving(false)}};return <Shell title={reading?"책 기록하기":"오늘의 발자국 남기기"} eyebrow="빠르게 기록하고, 나중에 더 채워도 괜찮아요" action={<button onClick={onCancel} className="btn-soft"><X size={18}/> 닫기</button>}><div className="mx-auto max-w-3xl card p-5 sm:p-8"><label className="text-lg font-black">{reading?"어떤 책을 읽었나요?":"오늘 어떤 일이 있었나요?"} <span className="text-brand-600">*</span></label><input autoFocus maxLength={150} value={title} onChange={e=>setTitle(e.target.value)} className="field mt-3 text-lg" placeholder="예: 과학 탐구 발표를 했어요"/><div className="mt-8 grid gap-5 sm:grid-cols-2"><label className="font-bold">날짜<input type="date" value={date} onChange={e=>setDate(e.target.value)} className="field mt-2 font-normal"/></label><div hidden={reading}><b>어떤 활동인가요?</b><div className="mt-2 flex flex-wrap gap-2">{categories.map(c=><button key={c.id} onClick={()=>setCategory(c.id)} className={`rounded-xl border px-3 py-2 text-sm font-semibold ${category===c.id?"border-brand-600 bg-brand-50 text-brand-700":"border-black/10 bg-white"}`}>{c.emoji} {c.label}</button>)}</div></div></div><label className="mt-7 block font-bold">한 줄로 남겨볼까요? <span className="font-normal text-black/35">선택</span><textarea value={description} onChange={e=>setDescription(e.target.value)} className="field mt-2 min-h-24 resize-none font-normal" placeholder="무엇을 했는지 간단히 적어보세요."/></label><button onClick={()=>setMore(!more)} className="mt-4 text-sm font-bold text-brand-700">{more?"질문 접기":"생각을 조금 더 남기기"} {more?"−":"+"}</button>{more&&<div className="mt-5 grid gap-4 sm:grid-cols-2"><label className="font-bold">나는 어떤 역할을 했나요?<textarea value={role} onChange={e=>setRole(e.target.value)} className="field mt-2 min-h-24 font-normal"/></label><label className="font-bold">무엇을 배웠나요?<textarea value={learning} onChange={e=>setLearning(e.target.value)} className="field mt-2 min-h-24 font-normal"/></label></div>}<div className="mt-7 grid gap-5 sm:grid-cols-2"><label className="font-bold">태그<input value={tags} onChange={e=>setTags(e.target.value)} className="field mt-2 font-normal" placeholder="환경, 과학, 발표"/></label><div><b>사진 <span className="font-normal text-black/35">선택</span></b><label className="mt-2 flex h-12 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-dashed border-brand-500 bg-brand-50 text-sm font-bold text-brand-700"><Upload size={17}/> 사진 추가<input type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={event=>setFiles(Array.from(event.target.files ?? []))}/></label>{files.length>0&&<p className="mt-1 text-sm">사진 {files.length}장 선택됨</p>}</div></div><div className="mt-8 flex items-center justify-between border-t pt-6"><span className="text-xs text-black/35">임시 저장됨</span><button disabled={!title.trim()||!date||saving} onClick={save} className="btn-primary disabled:cursor-not-allowed disabled:opacity-40"><Check size={18}/> {saving?"저장 중…":"발자국 저장하기"}</button></div>{error&&<p role="alert" className="mt-3 text-red-700">{error}</p>}</div></Shell>}
function Timeline({ activities, go }: { activities: Activity[]; go: (page: Page) => void }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [grid, setGrid] = useState(false);
  const search = query.trim().toLowerCase();
  const shown = activities.filter(record =>
    (filter === "all" || record.category === filter) &&
    [record.title, record.description, ...record.tags].join(" ").toLowerCase().includes(search)
  ).sort((a, b) => b.date.localeCompare(a.date));
  const months = new Map<string, Activity[]>();
  for (const record of shown) {
    const month = record.date.slice(0, 7);
    const group = months.get(month) ?? [];
    group.push(record);
    months.set(month, group);
  }

  return <Shell title="나의 기록" eyebrow={`${activities.length}개의 소중한 발자국`}
    action={<button onClick={() => go("record")} className="btn-primary" aria-label="기록 추가"><Plus size={18}/><span className="hidden sm:inline">기록 추가</span></button>}>
    <div className="card mb-6 flex flex-col gap-3 p-3 sm:flex-row">
      <label className="flex flex-1 items-center gap-2 rounded-2xl bg-cream px-4">
        <Search size={18} className="text-black/30" aria-hidden="true"/>
        <input aria-label="기록 검색" value={query} onChange={event => setQuery(event.target.value)}
          className="w-full bg-transparent py-3 outline-none" placeholder="제목, 내용, 태그 검색"/>
      </label>
      <select aria-label="활동 분야" value={filter} onChange={event => setFilter(event.target.value)} className="field w-full sm:w-40">
        <option value="all">모든 활동</option>
        {categories.map(category => <option key={category.id} value={category.id}>{category.label}</option>)}
      </select>
      <button className="btn-soft" aria-label={grid ? "타임라인 보기" : "카드 보기"} onClick={() => setGrid(!grid)}>
        {grid ? <List size={18}/> : <LayoutGrid size={18}/>}
      </button>
    </div>
    {!shown.length ? <Empty icon={activities.length ? "🔎" : "🌱"}
      title={activities.length ? "찾는 기록이 없어요" : "선택한 연도에 기록이 없어요"}
      text={activities.length ? "검색어나 필터를 바꿔보세요." : "기록을 추가하거나 다른 연도를 선택해 보세요."}/>
      : grid ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {shown.map(record => <ActivityCard key={record.id} a={record}/>)}
      </div> : <div className="relative ml-2 space-y-7 border-l-2 border-brand-100 pl-5 sm:ml-3 sm:pl-8">
        {[...months].map(([month, records]) => <section key={month} aria-labelledby={`month-${month}`} className="relative">
          <span aria-hidden="true" className="absolute -left-[27px] top-2 size-3 rounded-full bg-brand-600 ring-4 ring-cream sm:-left-[39px]"/>
          <header className="mb-3 flex items-center gap-3">
            <h2 id={`month-${month}`} className="text-lg font-black">
              <time dateTime={month}>{month.slice(0, 4)}년 {Number(month.slice(5))}월</time>
            </h2>
            <span className="pill bg-brand-100 text-brand-700">{records.length}개</span>
          </header>
          <ul className="space-y-3">
            {records.map(record => <li key={record.id}><ActivityCard a={record}/></li>)}
          </ul>
        </section>)}
      </div>}
  </Shell>;
}
function Reading({records,onAdd}:{records:Activity[];onAdd:()=>void}){
 return <Shell title="독서 기록" eyebrow="책에서 만난 생각을 모아요" action={<button onClick={onAdd} className="btn-primary"><Plus size={18}/> 책 기록</button>}>
   {records.length ? <div className="grid gap-4 sm:grid-cols-2">{records.map(record=><ActivityCard key={record.id} a={record}/>)}</div> : <Empty icon="📚" title="아직 독서 기록이 없어요" text="읽은 책을 저장하면 포트폴리오에도 넣을 수 있어요."/>}
 </Shell>
}
function Growth({activities}:{activities:Activity[]}){const counts=categories.map(c=>({ ...c,n:activities.filter(a=>a.category===c.id).length})).filter(x=>x.n);const max=Math.max(...counts.map(x=>x.n));return <Shell title="나의 성장" eyebrow="기록 속에서 발견한 나의 모습"><div className="grid grid-cols-2 gap-3 lg:grid-cols-4"><Stat icon={<Sparkles/>} n={String(activities.length)} label="전체 활동" color="bg-brand-100"/><Stat icon={<BookOpen/>} n={String(activities.filter(record=>record.category==="reading").length)} label="독서 활동" color="bg-[#f7e4d5]"/><Stat icon={<Compass/>} n={String(new Set(activities.flatMap(record=>record.tags)).size)} label="관심 태그" color="bg-[#dfe8f4]"/><Stat icon={<TrendingUp/>} n={String(new Set(activities.map(record=>record.date)).size)} label="기록한 날" color="bg-[#ece5f4]"/></div><div className="mt-7 grid gap-6 lg:grid-cols-2"><section className="card p-6"><h2 className="text-lg font-black">활동 분야</h2><p className="text-sm text-black/40">비교가 아닌, 나를 알아가는 숫자예요.</p><div className="mt-7 space-y-5">{counts.map(c=><div key={c.id}><div className="mb-2 flex justify-between text-sm"><b>{c.emoji} {c.label}</b><span>{c.n}개</span></div><div className="h-2 rounded-full bg-black/5"><div className="h-full rounded-full bg-brand-500" style={{width:`${c.n/max*100}%`}}/></div></div>)}</div></section><section className="card overflow-hidden bg-[#264a39] p-7 text-white"><span className="pill bg-white/10">선택 연도의 관심 분야</span><h2 className="mt-5 text-2xl font-black">기록에서 찾은 관심사</h2><p className="mt-3 text-sm leading-6 text-white/60">반복해서 등장하는 주제와 더 해 보고 싶은 활동을 살펴보세요.</p><div className="mt-8 flex flex-wrap gap-2">{[...new Set(activities.flatMap(record=>record.tags))].map(t=><span key={t} className="pill bg-white/10">#{t}</span>)}</div></section></div></Shell>}
function Portfolio({activities,name,userId}:{userId:string;activities:Activity[];name:string}){
 return <Shell title="포트폴리오 만들기" eyebrow="내보낼 기록을 골라보세요"><PortfolioExport userId={userId} activities={activities} name={name}/></Shell>;
}
function SettingsPage({userId,profile,onSave}:{userId:string;profile:Profile|null;onSave:(profile:Profile)=>void}){
 const [name,setName]=useState(profile?.display_name ?? "");
 const [bio,setBio]=useState(profile?.bio ?? "");
 const [pending,setPending]=useState(false);
 const [status,setStatus]=useState("");
 async function save(event:React.FormEvent<HTMLFormElement>){
   event.preventDefault();
   if(!name.trim()||pending)return;
   setPending(true);
   setStatus("");
   try {
     const {data,error}=await createClient().from("profiles").upsert({id:userId,display_name:name.trim(),bio:bio.trim()||null}).select("display_name,bio").single();
     if(error || !data) throw new Error();
     onSave(data);
     setStatus("프로필을 저장했어요.");
   } catch {
     setStatus("프로필을 저장하지 못했어요. 다시 시도해 주세요.");
   } finally {setPending(false)}
 }
 return <Shell title="설정" eyebrow="내 정보와 공개 범위를 관리해요"><div className="mx-auto max-w-3xl space-y-5"><section className="card p-6"><h2 className="text-lg font-black">프로필</h2><div className="mt-5 flex items-center gap-4"><div className="grid size-16 place-items-center rounded-full bg-peach text-3xl">🌱</div><div><b>{profile?.display_name ?? "내 프로필"}</b><p className="text-sm text-black/40">{profile?.bio ?? "이름과 소개를 등록해 보세요."}</p></div></div><form onSubmit={save} className="mt-5 space-y-3"><label className="block font-bold">이름 또는 별칭<input className="field mt-2 font-normal" value={name} onChange={e=>setName(e.target.value)} maxLength={80} required/></label><label className="block font-bold">소개<textarea className="field mt-2 font-normal" value={bio} onChange={e=>setBio(e.target.value)} maxLength={500}/></label><button type="submit" className="btn-primary" disabled={pending||!name.trim()}>{pending?"저장 중…":"프로필 저장"}</button><p role="status" className="text-sm">{status}</p></form></section><section className="card p-6"><div className="flex items-center justify-between"><div><h2 className="font-black">공개 포트폴리오</h2><p className="mt-1 text-sm text-black/40">기본값은 비공개입니다.</p></div><button className="h-7 w-12 rounded-full bg-black/10 p-1"><span className="block size-5 rounded-full bg-white shadow"/></button></div></section><section className="card p-6"><h2 className="font-black">데이터와 개인정보</h2><p className="mt-2 text-sm leading-6 text-black/45">내 기록과 사진은 나만 볼 수 있으며, 직접 선택한 포트폴리오만 공개할 수 있습니다.</p></section><section className="card flex items-center justify-between p-6"><div><h2 className="font-black">로그아웃</h2><p className="mt-1 text-sm text-black/40">이 기기에서 STEPfolio 사용을 종료합니다.</p></div><form action="/auth/signout" method="post"><button className="btn-soft" type="submit">로그아웃</button></form></section></div></Shell>}
function Empty({icon,title,text}:{icon:string;title:string;text:string}){return <div className="card py-16 text-center"><div className="text-4xl">{icon}</div><h3 className="mt-4 text-lg font-black">{title}</h3><p className="mt-2 text-sm text-black/40">{text}</p></div>}
function MobileNav({page,go}:{page:Page;go:(p:Page)=>void}){return <nav className="fixed inset-x-0 bottom-0 z-20 flex h-20 items-center justify-around border-t bg-white px-2 pb-2 lg:hidden">{nav.slice(0,2).map(n=><NavButton key={n.id} {...n} active={page===n.id} go={go}/>)}<button onClick={()=>go("record")} className="-mt-7 grid size-14 place-items-center rounded-full border-4 border-cream bg-brand-600 text-white shadow-lg" aria-label="기록 추가"><Plus/></button>{nav.slice(2,4).map(n=><NavButton key={n.id} {...n} active={page===n.id} go={go}/>)}</nav>}
function NavButton({id,label,icon:Icon,active,go}:{id:Page;label:string;icon:any;active:boolean;go:(p:Page)=>void}){return <button onClick={()=>go(id)} className={`flex w-16 flex-col items-center gap-1 text-[11px] font-bold ${active?"text-brand-700":"text-black/35"}`}><Icon size={20}/>{label}</button>}
