"use client";
// The editor for a blog section's body. It offers exactly what the site can show (packages/shared/src/richtext.ts):
// paragraphs, bullet lists (shown as tick lists on the site), numbered lists, bold, italic and links. Everything
// else (headings, quotes, code, pasted formatting) is turned off, so pasted text arrives as plain paragraphs.
import { useEffect } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Italic, Link2, List, ListOrdered, Redo2, Undo2, Unlink } from "lucide-react";
import type { RichDoc } from "@ga/shared/richtext";
import { cn } from "@/lib/utils";

export function RichTextEditor({ value, onChange, label, invalid }: { value: RichDoc; onChange: (doc: RichDoc) => void; label: string; invalid?: boolean }) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: false, blockquote: false, codeBlock: false, code: false, horizontalRule: false, strike: false, underline: false,
        trailingNode: false, dropcursor: false, gapcursor: false,
        link: { openOnClick: false, autolink: true, protocols: ["mailto", "tel"], HTMLAttributes: { rel: "noopener noreferrer", target: null } },
      }),
    ],
    content: value,
    editorProps: { attributes: { "aria-label": label, role: "textbox", "aria-multiline": "true", class: "tiptap prose-sm" } },
    onUpdate: ({ editor: e }) => onChange(e.getJSON() as RichDoc),
  });

  // a reset of the form (e.g. after saving) loads the new value
  useEffect(() => {
    if (editor && JSON.stringify(editor.getJSON()) !== JSON.stringify(value)) editor.commands.setContent(value, { emitUpdate: false });
  }, [editor, value]);

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e?.isActive("bold") ?? false, italic: e?.isActive("italic") ?? false, link: e?.isActive("link") ?? false,
      bullet: e?.isActive("bulletList") ?? false, ordered: e?.isActive("orderedList") ?? false,
      canUndo: e?.can().undo() ?? false, canRedo: e?.can().redo() ?? false,
    }),
  });

  const setLink = () => {
    if (!editor) return;
    const prev = (editor.getAttributes("link").href as string | undefined) ?? "";
    const href = window.prompt("Link address (a page on this site like /services#sop-writing, or https://…)", prev);
    if (href === null) return;
    if (href.trim() === "") editor.chain().focus().extendMarkRange("link").unsetLink().run();
    else if (/^(\/(?!\/)|#|https?:\/\/|mailto:|tel:)/i.test(href.trim())) editor.chain().focus().extendMarkRange("link").setLink({ href: href.trim() }).run();
    else window.alert("Links must start with /, #, https://, mailto: or tel:");
  };

  const btn = (on: boolean) => cn("rounded-lg p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-30", on && "bg-primary/15 text-brand-ink");
  return (
    <div className={cn("overflow-hidden rounded-xl border border-input bg-background focus-within:border-primary focus-within:ring-4 focus-within:ring-primary/20", invalid && "border-destructive")}>
      <div className="flex flex-wrap gap-0.5 border-b bg-muted/60 p-1" role="toolbar" aria-label={`${label} formatting`}>
        <button type="button" className={btn(!!state?.bold)} aria-pressed={!!state?.bold} aria-label="Bold" onClick={() => editor?.chain().focus().toggleBold().run()}><Bold className="size-4" /></button>
        <button type="button" className={btn(!!state?.italic)} aria-pressed={!!state?.italic} aria-label="Italic" onClick={() => editor?.chain().focus().toggleItalic().run()}><Italic className="size-4" /></button>
        <button type="button" className={btn(!!state?.bullet)} aria-pressed={!!state?.bullet} aria-label="Bullet list" onClick={() => editor?.chain().focus().toggleBulletList().run()}><List className="size-4" /></button>
        <button type="button" className={btn(!!state?.ordered)} aria-pressed={!!state?.ordered} aria-label="Numbered list" onClick={() => editor?.chain().focus().toggleOrderedList().run()}><ListOrdered className="size-4" /></button>
        <button type="button" className={btn(!!state?.link)} aria-pressed={!!state?.link} aria-label="Link" onClick={setLink}><Link2 className="size-4" /></button>
        {state?.link && <button type="button" className={btn(false)} aria-label="Remove link" onClick={() => editor?.chain().focus().unsetLink().run()}><Unlink className="size-4" /></button>}
        <span className="mx-1 w-px bg-border" aria-hidden="true" />
        <button type="button" className={btn(false)} aria-label="Undo" disabled={!state?.canUndo} onClick={() => editor?.chain().focus().undo().run()}><Undo2 className="size-4" /></button>
        <button type="button" className={btn(false)} aria-label="Redo" disabled={!state?.canRedo} onClick={() => editor?.chain().focus().redo().run()}><Redo2 className="size-4" /></button>
      </div>
      <EditorContent editor={editor} className="px-3 py-1 text-sm" />
    </div>
  );
}
