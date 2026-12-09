"use client";
import { useRouter } from "next/navigation";
import { Controller, FormProvider, useForm, useFormContext } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { countrySchema, type CountryData, type CountryInput } from "@ga/shared";
import { REGION_LABEL, REGIONS, slugify } from "@ga/shared/constants";
import { Select } from "@/components/ui/input";
import { Field, Section } from "@/components/form/field";
import { ColorField, FaqListField, RecordListField, SelectField, SeoFields, StatusField, StringListField, TextField } from "@/components/form/fields";
import { useActionRunner } from "@/components/form/use-action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { SaveBar } from "@/components/admin/save-bar";
import { LANDMARKS } from "@/lib/defaults";
import { deleteCountry, saveCountry } from "./actions";



export function CountryForm({ id, initial, webUrl }: { id: string | null; initial: CountryInput; webUrl: string }) {
  const router = useRouter();
  const form = useForm<CountryInput, unknown, CountryData>({ resolver: zodResolver(countrySchema), defaultValues: initial, mode: "onTouched" });
  const { pending, run } = useActionRunner(form.setError);
  const [slug, name] = form.watch(["slug", "name"]);

  const onSubmit = form.handleSubmit(async values => {
    const r = await run(() => saveCountry(id, values));
    if (!r) return;
    if (!id) router.push(`/countries/${r.data.id}`);
    else { form.reset(values); router.refresh(); }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <Section title="Destination" description="Its card on /countries, its page /countries/[slug], the menu and the departures board.">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="name" label="Name" onBlurValue={v => {
              if (!form.getValues("slug")) form.setValue("slug", slugify(v), { shouldValidate: true });
              if (!form.getValues("shortName")) form.setValue("shortName", v, { shouldValidate: true });
            }} />
            <TextField name="slug" label="Slug" hint={`Its page: /countries/${slug || "…"}. The 3D landmark on its card is matched by slug.`} />
            <TextField name="shortName" label="Short name" hint="Used on the spinning-world hero, e.g. UK." />
            <TextField name="city" label="Arrival city" hint="Where the flight lands, e.g. London." />
            <TextField name="airportCode" label="Airport code" hint="Three capital letters, e.g. LHR." />
            <SelectField name="region" label="Region" options={REGIONS.map(r => ({ value: r, label: REGION_LABEL[r] }))} />
            <ColorField name="ink" label="Ink colour" hint="The postcard and card colour (dark enough for white text)." />
            <LandmarkField />
          </div>
          <TextField name="tag" label="Tagline" multiline rows={2} hint="The sentence on its card and at the top of its page." />
        </Section>

        <Section title="Overview">
          <StringListField name="overview" label="Overview paragraphs" addLabel="Add paragraph" itemNoun="Paragraph" multiline />
          <StringListField name="helps" label="We help you with" addLabel="Add point" itemNoun="Point" />
        </Section>

        <Section title="Study visa">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="visaName" label="Visa name" hint="Words in brackets are left out on the card." />
            <TextField name="visaProcessingTime" label="Typical processing time" hint="Optional, e.g. 3–8 weeks." />
          </div>
          <StringListField name="visaRequirements" label="Requirements (the checklist)" addLabel="Add requirement" itemNoun="Requirement" />
          <StringListField name="visaHelps" label="How we help with your visa" addLabel="Add point" itemNoun="Point" />
        </Section>

        <Section title={`Why study in ${name || "this country"}`}>
          <StringListField name="why" label="Reasons" addLabel="Add reason" itemNoun="Reason" />
          <RecordListField name="universities" label="Renowned universities" addLabel="Add university" itemNoun="University"
            create={() => ({ name: "", description: "" })} fields={[{ key: "name", label: "Name" }, { key: "description", label: "What it's known for" }]} />
          <StringListField name="careers" label="Career opportunities" addLabel="Add point" itemNoun="Point" />
        </Section>

        <Section title="FAQ"><FaqListField /></Section>

        <Section title="Search and sharing"><SeoFields fallbackTitle={`Study in ${name || "…"}`} fallbackDescription={form.watch("tag") || "the tagline"} /></Section>

        <SaveBar pending={pending} dirty={form.formState.isDirty} status={<StatusField />}
          previewUrl={id && initial.status === "PUBLISHED" ? `${webUrl}/countries/${initial.slug}` : null}
          extra={id && (
            <ConfirmButton title={`Delete “${initial.name}”?`} description="The country, its study guide and all their FAQs are removed from the site. This can't be undone."
              onConfirm={async () => { if (await run(() => deleteCountry({ id }))) router.push("/countries"); }} />
          )} />
      </form>
    </FormProvider>
  );
}

/** The landmark sketch index is a number (-1 for none). */
function LandmarkField() {
  const { control } = useFormContext<CountryInput>();
  return (
    <Controller control={control} name="landmarkIndex" render={({ field }) => (
      <Field label="Postcard landmark" htmlFor="landmarkIndex" hint="The hand-drawn sketch on its postcards.">
        <Select id="landmarkIndex" value={String(field.value)} onChange={e => field.onChange(Number(e.target.value))}>
          <option value="-1">None</option>
          {LANDMARKS.map((l, i) => <option key={l} value={i}>{l}</option>)}
        </Select>
      </Field>
    )} />
  );
}
