"use client";
import { useRouter } from "next/navigation";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { serviceSchema, type ServiceData, type ServiceInput, type StepItem } from "@ga/shared";
import { SERVICE_STAGES, slugify } from "@ga/shared/constants";
import { Section } from "@/components/form/field";
import { ChipsInput, ColorField, FaqListField, IconField, RecordListField, SelectField, StatusField, StringListField, TextField } from "@/components/form/fields";
import { useActionRunner } from "@/components/form/use-action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { SaveBar } from "@/components/admin/save-bar";
import { deleteService, saveService } from "./actions";


export function ServiceForm({ id, initial, webUrl }: { id: string | null; initial: ServiceInput; webUrl: string }) {
  const router = useRouter();
  const form = useForm<ServiceInput, unknown, ServiceData>({ resolver: zodResolver(serviceSchema), defaultValues: initial, mode: "onTouched" });
  const { pending, run } = useActionRunner(form.setError);
  const slug = form.watch("slug");

  const onSubmit = form.handleSubmit(async values => {
    const r = await run(() => saveService(id, values));
    if (!r) return;
    if (!id) router.push(`/services/${r.data.id}`);
    else { form.reset(values); router.refresh(); }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <Section title="Service" description="Shown as one panel on /services, and in the header menu and footer.">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="name" label="Name" onBlurValue={v => { if (!form.getValues("slug")) form.setValue("slug", slugify(v), { shouldValidate: true }); }} />
            <TextField name="slug" label="Slug" hint={`Its address: /services#${slug || "…"}`} />
          </div>
          <TextField name="intro" label="Lead" multiline rows={2} hint="The sentence under the service's name." />
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField name="stage" label="Journey stage" options={SERVICE_STAGES.map(s => ({ value: s.key, label: `${s.name}: ${s.sub}` }))} />
            <IconField name="icon" />
            <ColorField name="tint" label="Panel colour" />
          </div>
        </Section>

        <Section title="What you get" description="The benefits listed in the panel.">
          <RecordListField name="benefits" label="Benefits" addLabel="Add benefit" itemNoun="Benefit" create={() => ({ title: "", text: "" })}
            fields={[{ key: "title", label: "Title" }, { key: "text", label: "Description" }]} />
        </Section>

        <Section title="How it works" description="The numbered process beside the benefits.">
          <RecordListField<StepItem> name="steps" label="Steps" addLabel="Add step" itemNoun="Step" create={() => ({ title: "", text: "", chips: [] })}
            fields={[{ key: "title", label: "Title" }, { key: "text", label: "Description" }]}
            extra={(item, update, i) => <ChipsInput label={`Step ${i + 1} tags`} value={item.chips} onChange={chips => update({ ...item, chips })} />} />
        </Section>

        <Section title="More about this service" description="The fold under the panel: overview, FAQ and why choose us.">
          <StringListField name="overview" label="Overview paragraphs" addLabel="Add paragraph" itemNoun="Paragraph" multiline />
          <FaqListField />
          <RecordListField name="why" label="Why choose us" addLabel="Add reason" itemNoun="Reason" create={() => ({ title: "", text: "" })}
            fields={[{ key: "title", label: "Title" }, { key: "text", label: "Description" }]} />
        </Section>

        <SaveBar pending={pending} dirty={form.formState.isDirty} status={<StatusField />}
          previewUrl={id ? `${webUrl}/services#${initial.slug}` : null}
          extra={id && (
            <ConfirmButton title={`Delete “${initial.name}”?`} description="The service and its FAQs are removed from the site. This can't be undone."
              onConfirm={async () => { if (await run(() => deleteService({ id }))) router.push("/services"); }} />
          )} />
      </form>
    </FormProvider>
  );
}
