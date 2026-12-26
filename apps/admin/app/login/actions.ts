"use server";
import { AuthError } from "next-auth";
import { signIn } from "@/lib/auth";
import { withBase } from "@/lib/base-path";

export type LoginState = { error: string | null };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  try {
    await signIn("credentials", { email: String(form.get("email") ?? ""), password: String(form.get("password") ?? ""), redirectTo: withBase("/") });
    return { error: null };
  } catch (err) {
    if (err instanceof AuthError) {
      const code = (err as AuthError & { code?: string }).code;
      if (code === "too_many_attempts") return { error: "Too many sign-in attempts. Please wait 15 minutes and try again." };
      return { error: "That email and password don't match an active account." };
    }
    throw err; // the redirect after a successful sign-in
  }
}
