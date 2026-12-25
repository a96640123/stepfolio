import { Flower2, Leaf } from "lucide-react";

export function GrowthTree({ year, count, checkedCount, achieved }: {
  year: string; count: number; checkedCount: number; achieved: boolean;
}) {
  const totalLeaves = count + checkedCount;
  const crowns = Math.max(1, Math.ceil(totalLeaves / 24));

  return <section aria-label={`${year}년 성장 나무`} className="card border-brand-100 bg-brand-50 p-6 lg:col-span-2">
    <h2 className="text-xl font-black text-brand-700">나의 성장 나무</h2>
    <p className="mt-1 text-sm text-ink">{year}년 기록 {count}개 · 세부 목표 완료 {checkedCount}개 · 잎 {totalLeaves}장{achieved ? " · 목표 달성 꽃이 피었어요" : ""}</p>
    <div aria-hidden="true" className="mt-5 flex max-h-72 flex-wrap items-end justify-center gap-5 overflow-auto rounded-2xl bg-white/70 p-4">
      {Array.from({ length: crowns }, (_, group) => {
        const leaves = Math.min(24, totalLeaves - group * 24);
        return <div key={group} className="relative h-36 w-32 shrink-0">
          <div className="absolute bottom-2 left-[calc(50%-3px)] h-24 w-1.5 rounded-full bg-[#8c6949]" />
          <div className="absolute bottom-1 left-8 h-1 w-16 rounded-full bg-brand-100" />
          <div className="absolute left-1 top-6 grid w-[120px] grid-cols-6 gap-y-1">
            {Array.from({ length: leaves }, (_, index) => (
              <Leaf key={index} size={18} className={index % 2 ? "rotate-12 fill-[#83aa82] text-brand-700" : "-rotate-12 fill-brand-100 text-brand-700"} />
            ))}
          </div>
          {group === 0 && achieved && <Flower2 size={26} className="absolute left-[calc(50%-13px)] top-0 fill-[#f4c8a6] text-[#9b3f30]" />}
        </div>;
      })}
    </div>
    <p className="mt-3 text-sm text-black/65">기록을 남기거나 세부 목표를 체크하면 잎이 한 장씩 늘어요. 큰 목표를 달성하면 꽃이 피어요.</p>
  </section>;
}
