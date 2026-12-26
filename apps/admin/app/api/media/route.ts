import { NextResponse } from "next/server";
import { imageSize, saveImage, sniffImage, deleteStored } from "@ga/db/storage";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { AuthError, assertUser } from "@/lib/session";
import { selectMedia, toMediaItem } from "@/lib/media";

// Uploads one image into the media library (multipart form: file, alt). Only signed-in users; the file's real type
// is read from its bytes (JPG, PNG, WebP, AVIF; never SVG, which can carry script), and its size is capped.
export async function POST(req: Request) {
  let user;
  try {
    user = await assertUser();
  } catch (e) {
    return NextResponse.json({ error: e instanceof AuthError ? e.message : "Not signed in" }, { status: 401 });
  }
  // serverless hosting (the Vercel preview) has no lasting disk, so uploaded files would vanish: say so plainly
  if (process.env.VERCEL) return NextResponse.json({ error: "Image uploads aren't available on this online preview (it has no permanent file storage). Everything else can still be edited." }, { status: 503 });
  const max = env().UPLOAD_MAX_BYTES;
  if (Number(req.headers.get("content-length") ?? "0") > max + 64 * 1024) return NextResponse.json({ error: `Files can be up to ${Math.round(max / 1048576)} MB.` }, { status: 413 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "Please choose an image to upload." }, { status: 400 });
  }
  const file = form.get("file"), alt = String(form.get("alt") ?? "").trim().slice(0, 300);
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Please choose an image to upload." }, { status: 400 });
  if (file.size > max) return NextResponse.json({ error: `Files can be up to ${Math.round(max / 1048576)} MB.` }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const mime = sniffImage(bytes);
  if (!mime) return NextResponse.json({ error: "Only JPG, PNG, WebP and AVIF images can be uploaded." }, { status: 415 });

  const path = await saveImage(bytes, mime);
  try {
    const size = imageSize(bytes, mime);
    const originalName = file.name.replace(/[^\w.\- ]+/g, "_").slice(0, 200) || "image";
    const m = await prisma.$transaction(async tx => {
      const row = await tx.media.create({
        data: { path, originalName, mimeType: mime, size: bytes.length, width: size?.width ?? null, height: size?.height ?? null, alt, uploadedById: user.id },
        select: selectMedia,
      });
      await tx.auditLog.create({ data: { userId: user.id, action: "upload", entityType: "Media", entityId: row.id, summary: `Uploaded ${originalName}` } });
      return row;
    });
    return NextResponse.json({ item: await toMediaItem(m) }, { status: 201 });
  } catch (err) {
    await deleteStored(path);
    console.error("[media] upload failed", err);
    return NextResponse.json({ error: "The upload failed. Please try again." }, { status: 500 });
  }
}
