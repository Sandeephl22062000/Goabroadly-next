"use client";
import { useRouter } from "next/navigation";
import { FormProvider, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ExternalLink } from "lucide-react";
import { whatsappLink, whatsappSchema, type WhatsAppButton, type WhatsAppButtonInput } from "@ga/shared/whatsapp";
import { Button } from "@/components/ui/button";
import { Section } from "@/components/form/field";
import { TextField } from "@/components/form/fields";
import { useActionRunner } from "@/components/form/use-action-form";
import { SaveBar } from "@/components/admin/save-bar";
import { saveWhatsApp } from "./actions";

export function WhatsAppForm({ initial, webUrl }: { initial: WhatsAppButton; webUrl: string }) {
  const router = useRouter();
  const form = useForm<WhatsAppButtonInput, unknown, WhatsAppButton>({ resolver: zodResolver(whatsappSchema), defaultValues: initial, mode: "onTouched" });
  const { pending, run } = useActionRunner(form.setError);
  const [number, message] = useWatch({ control: form.control, name: ["number", "message"] });
  const digits = (number ?? "").replace(/[\s()+-]/g, "");
  const testable = /^\d{8,15}$/.test(digits) && !!message?.trim();

  const onSubmit = form.handleSubmit(async values => {
    const r = await run(() => saveWhatsApp(values));
    if (r) { form.reset(r.data); router.refresh(); }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <Section title="WhatsApp button" description="The green button at the bottom right of the home page. One tap opens a WhatsApp chat with this number, the message already typed; the visitor presses send.">
          <TextField name="number" label="WhatsApp number" placeholder="917096177568"
            hint="Country code and number, e.g. 91 for India then the 10-digit mobile number. Spaces and + are fine." />
          <TextField name="message" label="Ready-made message" multiline rows={3} hint="Keep it short: the visitor can add to it before sending." />
          <TextField name="label" label="Button label" hint="Shown beside the button on hover, and read out by screen readers." />
          <div className="grid gap-1.5">
            <p className="text-xs text-muted-foreground">The visitor&apos;s WhatsApp opens with:</p>
            <p className="max-w-md whitespace-pre-line rounded-2xl rounded-bl-sm border border-dashed border-ok/50 bg-ok-bg px-3.5 py-2.5 text-sm">{message || "—"}</p>
          </div>
          <div>
            <Button asChild variant="outline" size="sm" className={testable ? undefined : "pointer-events-none opacity-50"}>
              <a href={testable ? whatsappLink({ number: digits, message }) : undefined} target="_blank" rel="noopener noreferrer" aria-disabled={!testable}>
                <ExternalLink />Try the link
              </a>
            </Button>
          </div>
        </Section>
        <SaveBar pending={pending} dirty={form.formState.isDirty} previewUrl={webUrl} />
      </form>
    </FormProvider>
  );
}
