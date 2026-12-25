import { revalidatePath } from "next/cache";
import { type NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (data?.claims) await supabase.auth.signOut();
  revalidatePath("/", "layout");
  const message = encodeURIComponent("안전하게 로그아웃되었습니다.");
  return NextResponse.redirect(new URL(`/login?message=${message}`, request.url), 302);
}
