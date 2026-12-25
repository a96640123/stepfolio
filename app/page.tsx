import { redirect } from "next/navigation";
import StepfolioApp from "@/components/stepfolio-app";
import { createClient } from "@/lib/supabase/server";
import { toActivity } from "@/lib/activity-row";

export default async function HomePage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect("/login");
  const [profile, activities] = await Promise.all([
    supabase.from("profiles").select("display_name, bio").eq("id", userId).maybeSingle(),
    supabase.from("activities").select("*").eq("user_id", userId)
      .order("activity_date", { ascending: false }).order("created_at", { ascending: false }),
  ]);

  return <StepfolioApp key={userId} userId={userId} profile={profile.data}
    initialRecords={(activities.data ?? []).map(toActivity)}
    loadFailed={Boolean(profile.error || activities.error)} />;
}
