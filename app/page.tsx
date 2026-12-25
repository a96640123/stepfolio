import { redirect } from "next/navigation";
import StepfolioApp from "@/components/stepfolio-app";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect("/login");
  return <StepfolioApp />;
}
