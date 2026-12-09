"use client";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { type z } from "zod";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, Section } from "@/components/form/field";
import { useActionRunner } from "@/components/form/use-action-form";
import { changePasswordSchema } from "@/lib/passwords";
import { changeOwnPassword } from "./actions";

type Values = z.input<typeof changePasswordSchema>;

export function PasswordForm() {
  const form = useForm<Values>({ resolver: zodResolver(changePasswordSchema), defaultValues: { current: "", next: "", confirm: "" }, mode: "onTouched" });
  const { pending, run } = useActionRunner(form.setError);
  const { errors } = form.formState;
  return (
    <FormProvider {...form}>
      <form noValidate onSubmit={form.handleSubmit(v => run(() => changeOwnPassword(v)))} className="max-w-md">
        <Section title="Change password" description="At least 12 characters, mixing letters with numbers or symbols. You'll be signed out everywhere and sign in again.">
          <Field label="Current password" htmlFor="current" error={errors.current?.message}>
            <Input id="current" type="password" autoComplete="current-password" aria-invalid={!!errors.current} {...form.register("current")} />
          </Field>
          <Field label="New password" htmlFor="next" error={errors.next?.message}>
            <Input id="next" type="password" autoComplete="new-password" aria-invalid={!!errors.next} {...form.register("next")} />
          </Field>
          <Field label="Repeat the new password" htmlFor="confirm" error={errors.confirm?.message}>
            <Input id="confirm" type="password" autoComplete="new-password" aria-invalid={!!errors.confirm} {...form.register("confirm")} />
          </Field>
          <div><Button type="submit" variant="brand" disabled={pending}>{pending && <Loader2 className="animate-spin" />}Change password</Button></div>
        </Section>
      </form>
    </FormProvider>
  );
}
