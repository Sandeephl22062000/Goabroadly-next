"use client";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { contactDetailsSchema, type ContactDetails, type ContactDetailsInput } from "@ga/shared/contact";
import { Section } from "@/components/form/field";
import { TextField } from "@/components/form/fields";
import { useActionRunner } from "@/components/form/use-action-form";
import { SaveBar } from "@/components/admin/save-bar";
import { saveContactDetails } from "./actions";

// where the details appear, so an editor knows what a change touches
const PLACES = [
  "The footer of every page, including the home page",
  "The Contact page: its call button and the phone and email cards",
  "The thank-you message after someone sends the enquiry form",
  "The footer of the Enquiries and Consultation bookings PDF reports",
];

export function ContactForm({ initial, webUrl }: { initial: ContactDetails; webUrl: string }) {
  const router = useRouter();
  const form = useForm<ContactDetailsInput, unknown, ContactDetails>({ resolver: zodResolver(contactDetailsSchema), defaultValues: initial, mode: "onTouched" });
  const { pending, run } = useActionRunner(form.setError);

  const onSubmit = form.handleSubmit(async values => {
    const r = await run(() => saveContactDetails(values));
    if (r) { form.reset(r.data); router.refresh(); }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <Section title="Phone and email" description="One phone number and one email address, used everywhere the site shows how to reach you.">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="phone" label="Phone number" placeholder="+91 70961 77568" hint="Written the way visitors should read it; tapping it dials the number." />
            <TextField name="email" label="Email address" type="email" placeholder="info@goabroadly.in" />
          </div>
          <div className="rounded-xl border bg-muted/40 p-4 text-sm">
            <p className="font-medium">Shown in</p>
            <ul className="mt-2 grid list-disc gap-1 pl-5 text-muted-foreground">{PLACES.map(p => <li key={p}>{p}</li>)}</ul>
            <p className="mt-3 text-xs text-muted-foreground">The WhatsApp button has its own number, set in WhatsApp button.</p>
          </div>
        </Section>
        <SaveBar pending={pending} dirty={form.formState.isDirty} previewUrl={`${webUrl}/contact`} />
      </form>
    </FormProvider>
  );
}
