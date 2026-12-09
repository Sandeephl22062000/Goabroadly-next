import { Readable } from "node:stream";
import { openStored } from "@ga/db/storage";
import { currentUser } from "@/lib/session";

// Image previews inside the admin (the same files the public site serves at /uploads). Signed-in users only.
export async function GET(_req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  if (!(await currentUser())) return new Response("Not signed in", { status: 401 });
  const file = await openStored((await params).path.join("/"));
  if (!file) return new Response("Not found", { status: 404 });
  return new Response(Readable.toWeb(file.stream) as ReadableStream, {
    headers: { "Content-Type": file.mime, "Content-Length": String(file.size), "Cache-Control": "private, max-age=3600", "X-Content-Type-Options": "nosniff" },
  });
}
