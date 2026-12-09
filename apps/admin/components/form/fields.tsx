"use client";
// Form fields shared by the content forms. Each one connects itself to the surrounding React Hook Form by `name`.
import type { ReactNode } from "react";
import { Controller, get, useFormContext, type FieldErrors, type FieldValues } from "react-hook-form";
import { ICON, ICON_NAMES } from "@ga/shared/icons";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Field } from "./field";
import { ListEditor } from "./list-editor";
import { ImagePicker } from "./image-picker";

/** The error message at a field path, if any (also the array-level "add at least one" messages). */
export function errorAt(errors: FieldErrors<FieldValues>, name: string): string | undefined {
  const e = get(errors, name) as { message?: string; root?: { message?: string } } | undefined;
  return e?.message ?? e?.root?.message;
}

export function TextField({ name, label, hint, multiline, rows, placeholder, onBlurValue, type = "text" }: {
  name: string; label: string; hint?: string; multiline?: boolean; rows?: number; placeholder?: string; onBlurValue?: (v: string) => void; type?: "text" | "date" | "email";
}) {
  const { register, formState: { errors } } = useFormContext();
  const error = errorAt(errors, name);
  const reg = register(name, onBlurValue ? { onBlur: e => onBlurValue(String((e.target as HTMLInputElement).value)) } : undefined);
  return (
    <Field label={label} htmlFor={name} hint={hint} error={error}>
      {multiline
        ? <Textarea id={name} rows={rows ?? 3} placeholder={placeholder} aria-invalid={!!error} {...reg} />
        : <Input id={name} type={type} placeholder={placeholder} aria-invalid={!!error} {...reg} />}
    </Field>
  );
}

/** A list of plain text items (paragraphs or bullet points). */
export function StringListField({ name, label, hint, addLabel = "Add item", multiline = false, itemNoun = "Item" }: {
  name: string; label: string; hint?: string; addLabel?: string; multiline?: boolean; itemNoun?: string;
}) {
  const { control, formState: { errors } } = useFormContext();
  return (
    <Field label={label} hint={hint}>
      <Controller control={control} name={name} render={({ field }) => (
        <ListEditor<string> value={(field.value as string[]) ?? []} onChange={field.onChange} create={() => ""} addLabel={addLabel}
          itemLabel={i => `${itemNoun.toLowerCase()} ${i + 1}`} error={errorAt(errors, name)}
          renderItem={(item, update, i) => {
            const err = errorAt(errors, `${name}.${i}`), props = { value: item, "aria-label": `${itemNoun} ${i + 1}`, "aria-invalid": !!err };
            return (
              <>
                {multiline ? <Textarea rows={3} {...props} onChange={e => update(e.target.value)} /> : <Input {...props} onChange={e => update(e.target.value)} />}
                {err && <p className="mt-1 text-xs text-destructive">{err}</p>}
              </>
            );
          }} />
      )} />
    </Field>
  );
}

type Sub = { key: string; label: string; multiline?: boolean; width?: string };

/** A list of small records (e.g. { title, text }), each edited as a row of inputs. */
export function RecordListField<T extends Record<string, unknown>>({ name, label, hint, addLabel, itemNoun, fields, create, extra }: {
  name: string; label: string; hint?: string; addLabel: string; itemNoun: string; fields: Sub[]; create: () => T;
  extra?: (item: T, update: (next: T) => void, index: number) => ReactNode;
}) {
  const { control, formState: { errors } } = useFormContext();
  return (
    <Field label={label} hint={hint}>
      <Controller control={control} name={name} render={({ field }) => (
        <ListEditor<T> value={(field.value as T[]) ?? []} onChange={field.onChange} create={create} addLabel={addLabel}
          itemLabel={i => `${itemNoun.toLowerCase()} ${i + 1}`} error={errorAt(errors, name)}
          renderItem={(item, update, i) => (
            <div className="grid gap-2">
              {fields.map(f => {
                const err = errorAt(errors, `${name}.${i}.${f.key}`), v = String(item[f.key] ?? "");
                const common = { value: v, "aria-label": `${itemNoun} ${i + 1}: ${f.label}`, placeholder: f.label, "aria-invalid": !!err };
                return (
                  <div key={f.key}>
                    {f.multiline
                      ? <Textarea rows={2} {...common} onChange={e => update({ ...item, [f.key]: e.target.value })} />
                      : <Input {...common} onChange={e => update({ ...item, [f.key]: e.target.value })} />}
                    {err && <p className="mt-1 text-xs text-destructive">{err}</p>}
                  </div>
                );
              })}
              {extra?.(item, update, i)}
            </div>
          )} />
      )} />
    </Field>
  );
}

/** Small tags inside a record (the chips under each service step), as one comma-separated input. */
export function ChipsInput({ value, onChange, label }: { value: string[]; onChange: (v: string[]) => void; label: string }) {
  return (
    <Input aria-label={label} placeholder="Tags, separated by commas (optional)" defaultValue={value.join(", ")}
      onBlur={e => onChange(e.target.value.split(",").map(s => s.trim()).filter(Boolean))} />
  );
}

export function IconField({ name, label = "Icon" }: { name: string; label?: string }) {
  const { control, formState: { errors } } = useFormContext();
  return (
    <Controller control={control} name={name} render={({ field }) => (
      <Field label={label} htmlFor={name} error={errorAt(errors, name)}>
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-md border bg-muted">
            <svg viewBox="0 0 24 24" className="size-5 fill-none stroke-current" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"
              dangerouslySetInnerHTML={{ __html: ICON[field.value as keyof typeof ICON] ?? "" }} />
          </span>
          <Select id={name} value={String(field.value ?? "")} onChange={e => field.onChange(e.target.value)}>
            {ICON_NAMES.map(n => <option key={n} value={n}>{n}</option>)}
          </Select>
        </div>
      </Field>
    )} />
  );
}

export function ColorField({ name, label, hint }: { name: string; label: string; hint?: string }) {
  const { control, formState: { errors } } = useFormContext();
  return (
    <Controller control={control} name={name} render={({ field }) => (
      <Field label={label} htmlFor={name} hint={hint} error={errorAt(errors, name)}>
        <div className="flex items-center gap-2">
          <input type="color" aria-label={`${label} picker`} value={/^#[0-9a-f]{6}$/i.test(String(field.value)) ? String(field.value) : "#000000"}
            onChange={e => field.onChange(e.target.value.toUpperCase())} className="h-9 w-12 cursor-pointer rounded border bg-background p-1" />
          <Input id={name} value={String(field.value ?? "")} onChange={e => field.onChange(e.target.value)} className="w-32 font-mono" />
        </div>
      </Field>
    )} />
  );
}

export function SelectField({ name, label, options, hint }: { name: string; label: string; options: { value: string; label: string }[]; hint?: string }) {
  const { register, formState: { errors } } = useFormContext();
  return (
    <Field label={label} htmlFor={name} hint={hint} error={errorAt(errors, name)}>
      <Select id={name} {...register(name)}>
        {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </Select>
    </Field>
  );
}

/** Published / draft, as a switch. Drafts never appear on the public site. */
export function StatusField({ name = "status" }: { name?: string }) {
  const { control } = useFormContext();
  return (
    <Controller control={control} name={name} render={({ field }) => (
      <label className="flex items-center gap-2 text-sm font-medium">
        <Switch checked={field.value === "PUBLISHED"} onCheckedChange={on => field.onChange(on ? "PUBLISHED" : "DRAFT")} />
        {field.value === "PUBLISHED" ? "Published" : "Draft (hidden from the site)"}
      </label>
    )} />
  );
}

/** Search-engine title and description, and the image shown when the page is shared. */
export function SeoFields({ fallbackTitle, fallbackDescription }: { fallbackTitle: string; fallbackDescription: string }) {
  const { control } = useFormContext();
  return (
    <>
      <TextField name="seoTitle" label="SEO title" hint={`Up to 70 characters. Empty: "${fallbackTitle}"`} />
      <TextField name="seoDescription" label="SEO description" multiline rows={2} hint={`Up to 170 characters. Empty: "${fallbackDescription.slice(0, 90)}${fallbackDescription.length > 90 ? "…" : ""}"`} />
      <Controller control={control} name="ogImageId" render={({ field }) => (
        <Field label="Share image" hint="Shown when the page is shared on social media or messaging apps.">
          <ImagePicker value={(field.value as string | null) ?? null} onChange={field.onChange} />
        </Field>
      )} />
    </>
  );
}

/** The FAQs of one item (question and answer), edited inline. */
export function FaqListField({ name = "faqs" }: { name?: string }) {
  return (
    <RecordListField name={name} label="Frequently asked questions" addLabel="Add question" itemNoun="Question"
      create={() => ({ question: "", answer: "" })}
      fields={[{ key: "question", label: "Question" }, { key: "answer", label: "Answer", multiline: true }]} />
  );
}
