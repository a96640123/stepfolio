"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function authRedirect(path: string, type: "error" | "message", text: string): never {
  redirect(`${path}?${type}=${encodeURIComponent(text)}`);
}

function signUpErrorMessage(code?: string, message?: string) {
  if (
    code === "over_email_send_rate_limit" ||
    message?.toLowerCase().includes("email rate limit exceeded")
  ) {
    return "인증 이메일 발송 한도를 초과했어요. 잠시 후 다시 시도해 주세요.";
  }
  if (code === "email_address_not_authorized") {
    return "현재 Supabase 이메일 설정에서 허용되지 않은 이메일 주소예요.";
  }
  if (code === "user_already_exists") {
    return "이미 가입된 이메일이에요. 로그인해 주세요.";
  }
  return message ?? "회원가입 중 오류가 발생했어요. 잠시 후 다시 시도해 주세요.";
}

export async function login(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) authRedirect("/login", "error", "이메일과 비밀번호를 입력해 주세요.");
  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) authRedirect("/login", "error", "이메일 또는 비밀번호를 확인해 주세요.");
  redirect("/");
}

export async function signUp(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const passwordConfirm = String(formData.get("passwordConfirm") ?? "");
  if (!email || !password || !passwordConfirm) authRedirect("/sign-up", "error", "모든 항목을 입력해 주세요.");
  if (password.length < 6) authRedirect("/sign-up", "error", "비밀번호는 6자 이상이어야 합니다.");
  if (password !== passwordConfirm) authRedirect("/sign-up", "error", "비밀번호가 서로 일치하지 않습니다.");

  const origin = (await headers()).get("origin") ?? "http://localhost:3000";
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: `${origin}/auth/callback` } });
  if (error) {
    authRedirect(
      "/sign-up",
      "error",
      signUpErrorMessage(error.code, error.message),
    );
  }
  if (data.session) redirect("/");
  authRedirect("/login", "message", "인증 이메일을 확인해주세요. 이메일 인증 후 로그인할 수 있어요.");
}
