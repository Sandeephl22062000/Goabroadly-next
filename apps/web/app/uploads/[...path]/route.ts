import { Readable } from "node:stream";
import { openStored } from "@ga/db/storage";

// Serves uploaded images from UPLOAD_DIR (see packages/db/src/storage.ts). File names are random and never reused,
// so browsers may cache them for a year.
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const file = await openStored((await params).path.join("/"));
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(Readable.toWeb(file.stream) as ReadableStream, {
    headers: {
      "Content-Type": file.mime,
      "Content-Length": String(file.size),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
