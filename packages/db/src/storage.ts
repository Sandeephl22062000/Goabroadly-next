// Uploaded files on local disk. The admin writes them, the web app serves them at /uploads/<path>, and the database
// stores only the relative path (Media.path). Every file operation goes through here, so another storage backend can
// replace this module later without touching its callers.
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import { createReadStream, type ReadStream } from "node:fs";
import path from "node:path";

export const IMAGE_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
} as const;
export type ImageMime = keyof typeof IMAGE_TYPES;
const MIME_OF_EXT: Record<string, ImageMime> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif" };

/** The folder uploads live in: UPLOAD_DIR, relative to the app's working folder (both apps use ../../uploads). */
export function uploadRoot(): string {
  return path.resolve(process.cwd(), process.env.UPLOAD_DIR || "../../uploads");
}

/** The public URL path of a stored file (served by the web app). */
export const publicPath = (relPath: string): string => `/uploads/${relPath.split(path.sep).join("/")}`;

/**
 * What kind of image the bytes really are, from their signature; null if they are not one of the allowed types.
 * The browser's claimed type and the file name are never trusted.
 */
export function sniffImage(buf: Uint8Array): ImageMime | null {
  const at = (i: number, ...bytes: number[]) => bytes.every((b, k) => buf[i + k] === b);
  const ascii = (i: number, s: string) => [...s].every((ch, k) => buf[i + k] === ch.charCodeAt(0));
  if (buf.length < 12) return null;
  if (at(0, 0xff, 0xd8, 0xff)) return "image/jpeg";
  if (at(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "image/png";
  if (ascii(0, "RIFF") && ascii(8, "WEBP")) return "image/webp";
  if (ascii(4, "ftyp") && (ascii(8, "avif") || ascii(8, "avis"))) return "image/avif";
  return null;
}

/**
 * A safe absolute path inside the upload folder for a stored relative path, or null for anything else
 * (absolute paths, "..", hidden files, unknown extensions).
 */
export function resolveStored(relPath: string): string | null {
  if (!/^[A-Za-z0-9_\-/.]+$/.test(relPath) || relPath.split("/").some(p => p === "" || p.startsWith("."))) return null;
  const ext = relPath.split(".").pop()?.toLowerCase() ?? "";
  if (!(ext in MIME_OF_EXT)) return null;
  const root = uploadRoot();
  const full = path.resolve(root, relPath);
  return full.startsWith(root + path.sep) ? full : null;
}

export const mimeOfPath = (relPath: string): ImageMime | null => MIME_OF_EXT[relPath.split(".").pop()?.toLowerCase() ?? ""] ?? null;

/** Saves the bytes as uploads/YYYY/MM/<random>.<ext> and returns the relative path. */
export async function saveImage(bytes: Uint8Array, mime: ImageMime, now = new Date()): Promise<string> {
  const rel = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomUUID()}.${IMAGE_TYPES[mime]}`;
  const full = resolveStored(rel);
  if (!full) throw new Error("Could not build an upload path");
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, bytes, { flag: "wx" });
  return rel;
}

export async function deleteStored(relPath: string): Promise<void> {
  const full = resolveStored(relPath);
  if (!full) return;
  await fs.rm(full, { force: true });
}

/** Opens a stored file for reading, or null if it doesn't exist. */
export async function openStored(relPath: string): Promise<{ stream: ReadStream; size: number; mime: ImageMime } | null> {
  const full = resolveStored(relPath), mime = mimeOfPath(relPath);
  if (!full || !mime) return null;
  try {
    const stat = await fs.stat(full);
    if (!stat.isFile()) return null;
    return { stream: createReadStream(full), size: stat.size, mime };
  } catch {
    return null;
  }
}

/** Width and height from the image header, for the common formats (null if unknown). */
export function imageSize(buf: Uint8Array, mime: ImageMime): { width: number; height: number } | null {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  try {
    if (mime === "image/png") return { width: dv.getUint32(16), height: dv.getUint32(20) };
    if (mime === "image/jpeg") {
      let i = 2;
      while (i + 9 < buf.length) {
        if (buf[i] !== 0xff) return null;
        const marker = buf[i + 1] ?? 0, len = dv.getUint16(i + 2);
        // start-of-frame markers carry the size (not DHT 0xC4, JPG 0xC8 or DAC 0xCC)
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { height: dv.getUint16(i + 5), width: dv.getUint16(i + 7) };
        i += 2 + len;
      }
      return null;
    }
    if (mime === "image/webp") {
      const chunk = String.fromCharCode(...buf.slice(12, 16));
      if (chunk === "VP8X") return { width: 1 + (dv.getUint32(24, true) & 0xffffff), height: 1 + (dv.getUint32(27, true) & 0xffffff) };
      if (chunk === "VP8 ") return { width: dv.getUint16(26, true) & 0x3fff, height: dv.getUint16(28, true) & 0x3fff };
      if (chunk === "VP8L") {
        const b = dv.getUint32(21, true);
        return { width: 1 + (b & 0x3fff), height: 1 + ((b >> 14) & 0x3fff) };
      }
    }
  } catch {
    return null;
  }
  return null;
}
