"use client";
import { useRouter } from "next/navigation";
import { Controller, FormProvider, useForm, useFormContext } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { blogPostSchema, emptyDoc, type BlogPostData, type BlogPostInput, type BlogSection } from "@ga/shared";
import { slugify } from "@ga/shared/constants";
import { Input } from "@/components/ui/input";
import { Field, Section } from "@/components/form/field";
import { ColorField, errorAt, IconField, RecordListField, SelectField, SeoFields, StatusField, StringListField, TextField } from "@/components/form/fields";
import { ListEditor } from "@/components/form/list-editor";
import { RichTextEditor } from "@/components/form/rich-text-editor";
import { useActionRunner } from "@/components/form/use-action-form";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { SaveBar } from "@/components/admin/save-bar";
import { deletePost, savePost } from "./actions";

type Option = { value: string; label: string };


export function PostForm({ id, initial, categories, stages, webUrl }: { id: string | null; initial: BlogPostInput; categories: Option[]; stages: Option[]; webUrl: string }) {
  const router = useRouter();
  const form = useForm<BlogPostInput, unknown, BlogPostData>({ resolver: zodResolver(blogPostSchema), defaultValues: initial, mode: "onTouched" });
  const { pending, run } = useActionRunner(form.setError);
  const slug = form.watch("slug");

  const onSubmit = form.handleSubmit(async values => {
    const r = await run(() => savePost(id, values));
    if (!r) return;
    if (!id) router.push(`/blog/${r.data.id}`);
    else { form.reset(values); router.refresh(); }
  });

  return (
    <FormProvider {...form}>
      <form onSubmit={onSubmit} noValidate className="grid gap-5">
        <Section title="Post" description="Its page /blog/[slug], its card on /blog, its page in the journal hero and its place on the reading path.">
          <TextField name="title" label="Title" onBlurValue={v => { if (!form.getValues("slug")) form.setValue("slug", slugify(v), { shouldValidate: true }); }} />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField name="slug" label="Slug" hint={`Its address: /blog/${slug || "…"}`} />
            <TextField name="shortTitle" label="Short title" hint="On the reading path and the journal hero, e.g. “Writing your SOP”." />
            <SelectField name="categoryId" label="Topic" options={categories} hint="Used by the topic filter on /blog." />
            <SelectField name="stageId" label="Journey stage" options={stages} hint="Where it sits on the reading path." />
            <TextField name="publishedAt" label="Date" type="date" hint="Shown as e.g. Nov 12, 2026. Newest first on /blog." />
            <div className="grid grid-cols-2 gap-4"><ColorField name="color" label="Colour" /><IconField name="icon" /></div>
          </div>
          <TextField name="excerpt" label="Excerpt" multiline rows={2} hint="On its card and under the title." />
        </Section>

        <Section title="Article">
          <StringListField name="intro" label="Introduction" addLabel="Add paragraph" itemNoun="Paragraph" multiline hint="The first paragraph is shown larger." />
          <SectionsField />
        </Section>

        <Section title="Key takeaways and help">
          <StringListField name="takeaways" label="Key takeaways" addLabel="Add takeaway" itemNoun="Takeaway" />
          <RecordListField name="related" label="How GoAbroadly can help (links)" addLabel="Add link" itemNoun="Link" create={() => ({ href: "/services#", label: "" })}
            hint="Links on this site, e.g. /services#sop-writing." fields={[{ key: "label", label: "Link text" }, { key: "href", label: "Address (starts with /)" }]} />
        </Section>

        <Section title="Search and sharing"><SeoFields fallbackTitle={form.watch("title") || "the title"} fallbackDescription={form.watch("excerpt") || "the excerpt"} /></Section>

        <SaveBar pending={pending} dirty={form.formState.isDirty} status={<StatusField />}
          previewUrl={id && initial.status === "PUBLISHED" ? `${webUrl}/blog/${initial.slug}` : null}
          extra={id && (
            <ConfirmButton title={`Delete “${initial.title}”?`} description="The post is removed from the blog. This can't be undone."
              onConfirm={async () => { if (await run(() => deletePost({ id }))) router.push("/blog"); }} />
          )} />
      </form>
    </FormProvider>
  );
}

/** The article's sections: each has an anchor (for the "on this page" links), a heading and a rich-text body. */
function SectionsField() {
  const { control, formState: { errors } } = useFormContext<BlogPostInput>();
  return (
    <Field label="Sections" hint="Each section gets a heading and an entry in the “On this page” links. Bullet lists show as tick lists on the site.">
      <Controller control={control} name="sections" render={({ field }) => (
        <ListEditor<BlogSection> value={field.value} onChange={field.onChange} create={() => ({ anchor: "", heading: "", body: emptyDoc() })}
          addLabel="Add section" itemLabel={i => `section ${i + 1}`} error={errorAt(errors, "sections")}
          renderItem={(s, update, i) => {
            const e = (k: string) => errorAt(errors, `sections.${i}.${k}`);
            return (
              <div className="grid gap-2">
                <div className="grid gap-2 sm:grid-cols-[2fr_1fr]">
                  <div>
                    <Input value={s.heading} placeholder="Heading" aria-label={`Section ${i + 1} heading`} aria-invalid={!!e("heading")}
                      onChange={ev => update({ ...s, heading: ev.target.value })}
                      onBlur={ev => { if (!s.anchor) update({ ...s, heading: ev.target.value, anchor: slugify(ev.target.value.replace(/^\d+\.\s*/, "")).slice(0, 40) }); }} />
                    {e("heading") && <p className="mt-1 text-xs text-destructive">{e("heading")}</p>}
                  </div>
                  <div>
                    <Input value={s.anchor} placeholder="anchor" aria-label={`Section ${i + 1} anchor`} aria-invalid={!!e("anchor")} className="font-mono"
                      onChange={ev => update({ ...s, anchor: ev.target.value })} />
                    {e("anchor") && <p className="mt-1 text-xs text-destructive">{e("anchor")}</p>}
                  </div>
                </div>
                <RichTextEditor value={s.body} onChange={body => update({ ...s, body })} label={`Section ${i + 1} text`} invalid={!!e("body")} />
              </div>
            );
          }} />
      )} />
    </Field>
  );
}
