import { describe, expect, it } from "vitest";
import { imageSize, mimeOfPath, publicPath, resolveStored, sniffImage } from "../src/storage";

const PNG_1x1 = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");

describe("sniffImage", () => {
  it("recognises images by their bytes", () => {
    expect(sniffImage(PNG_1x1)).toBe("image/png");
    expect(sniffImage(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBe("image/jpeg");
    expect(sniffImage(Buffer.from("RIFF\0\0\0\0WEBPVP8 "))).toBe("image/webp");
    expect(sniffImage(Buffer.from("\0\0\0\x1cftypavif\0\0"))).toBe("image/avif");
  });
  it("refuses anything else, whatever it claims to be", () => {
    expect(sniffImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>'))).toBeNull();
    expect(sniffImage(Buffer.from("GIF89a\0\0\0\0\0\0"))).toBeNull();
    expect(sniffImage(Buffer.from("short"))).toBeNull();
  });
});

describe("resolveStored", () => {
  it("allows stored paths inside the upload folder", () => {
    expect(resolveStored("2026/12/abc-123.webp")).toMatch(/uploads[\\/]2026[\\/]12[\\/]abc-123\.webp$/);
  });
  it.each(["../package.json", "2026/../../secret.png", "/etc/passwd.png", "2026//x.png", ".hidden.png", "2026/x.svg", "2026/x.html", "a b.png", "x.png\0.txt"])(
    "refuses %s", p => expect(resolveStored(p)).toBeNull(),
  );
});

describe("helpers", () => {
  it("knows the type and public address of a stored file", () => {
    expect(mimeOfPath("2026/12/a.JPG")).toBe("image/jpeg");
    expect(mimeOfPath("2026/12/a.gif")).toBeNull();
    expect(publicPath("2026/12/a.png")).toBe("/uploads/2026/12/a.png");
  });
  it("reads a PNG's size from its header", () => {
    expect(imageSize(PNG_1x1, "image/png")).toEqual({ width: 1, height: 1 });
  });
});
