"use client";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { guideSchema, type GuideData, type GuideInput } from "@ga/shared";
import { Section } from "@/components/form/field";
import { FaqListField, SeoFields, StatusField, StringListField, TextField } from "@/components/form/fields";
import { useActionRunner } from "@/components/form/use-action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { SaveBar } from "@/components/admin/save-bar";
import { deleteGuide, saveGuide } from "./actions";


export function GuideForm({ countryId, countryName, slug, exists, initial, webUrl }: {
  countryId: string; countryName: string; slug: string; exists: boolean; initial: GuideInput; webUrl: string;
}) {
  const router = useRouter();
  const form = useForm<GuideInput, unknown, GuideData>({ resolver: zodResolver(guideSchema), defaultValues: initial, mode: "onTouched" });
  const { pending, run } = useActionRunner(form.setError);
  const onSubmit = form.handleSubmit(async values => {
    if (await run(() => saveGuide(countryId, values))) { form.reset(values); router.refresh(); }
  });
  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <Section title="Guide" description={`The ${countryName} guide on /study-abroad/${slug}, and its card on /study-abroad.`}>
          <TextField name="summary" label="Summary" multiline rows={2} hint="On its card and at the top of the guide." />
          <StringListField name="intro" label={`Why students choose ${countryName}`} addLabel="Add paragraph" itemNoun="Paragraph" multiline />
        </Section>
        <Section title="Universities, costs and scholarships">
          <StringListField name="universities" label="Top universities" addLabel="Add university" itemNoun="University" />
          <StringListField name="fees" label="Tuition fees and living costs" addLabel="Add point" itemNoun="Point" />
          <StringListField name="scholarships" label="Scholarships" addLabel="Add scholarship" itemNoun="Scholarship" />
        </Section>
        <Section title="Student life and visa">
          <StringListField name="life" label="Student life" addLabel="Add point" itemNoun="Point" />
          <StringListField name="visa" label="Visa process" addLabel="Add point" itemNoun="Point" />
        </Section>
        <Section title="FAQ"><FaqListField /></Section>
        <Section title="Search and sharing"><SeoFields fallbackTitle={`Study in ${countryName}`} fallbackDescription={form.watch("summary") || "the summary"} /></Section>
        <SaveBar pending={pending} dirty={form.formState.isDirty} status={<StatusField />}
          previewUrl={exists && initial.status === "PUBLISHED" ? `${webUrl}/study-abroad/${slug}` : null}
          extra={exists && (
            <ConfirmButton title={`Delete the ${countryName} study guide?`} description="The guide and its FAQs are removed from the site; the country page stays. This can't be undone."
              onConfirm={async () => { if (await run(() => deleteGuide({ countryId }))) router.refresh(); }} />
          )} />
      </form>
    </FormProvider>
  );
}
