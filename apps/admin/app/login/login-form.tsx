"use client";
import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { login, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, { error: null });
  return (
    <form action={action} className="grid gap-5">
      <div className="grid gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" placeholder="you@goabroadly.in" className="h-11" type="email" autoComplete="username" required autoFocus />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="password">Password</Label>
        <Input id="password" name="password" className="h-11" type="password" autoComplete="current-password" required />
      </div>
      {state.error && <p className="rounded-xl border border-destructive/40 bg-danger-bg px-3.5 py-2.5 text-sm font-medium text-destructive" role="alert">{state.error}</p>}
      <Button type="submit" variant="brand" size="lg" className="mt-1 w-full" disabled={pending}>{pending && <Loader2 className="animate-spin" />}Sign in</Button>
    </form>
  );
}
