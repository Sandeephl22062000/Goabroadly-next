import { describe, expect, it } from "vitest";
import { DEFAULT_WHATSAPP, readWhatsApp, whatsappLink, whatsappSchema } from "./whatsapp";

describe("WhatsApp button", () => {
  it("the default passes its own check", () => expect(whatsappSchema.parse(DEFAULT_WHATSAPP)).toEqual(DEFAULT_WHATSAPP));
  it("tidies the number", () => expect(whatsappSchema.parse({ ...DEFAULT_WHATSAPP, number: "+91 (70961) 77568" }).number).toBe("917096177568"));
  it.each([[{ number: "12345" }], [{ number: "91 7096 abc" }], [{ message: "  " }], [{ label: "" }]])("refuses %o", change => {
    expect(whatsappSchema.safeParse({ ...DEFAULT_WHATSAPP, ...change }).success).toBe(false);
  });
  it("falls back to the default when nothing valid is stored", () => {
    expect(readWhatsApp(undefined)).toBe(DEFAULT_WHATSAPP);
    expect(readWhatsApp({ number: "1" })).toBe(DEFAULT_WHATSAPP);
  });
  it("builds the chat link with the message typed in", () => {
    expect(whatsappLink({ number: "917096177568", message: "Hi, I'd like help & advice\nThanks" }))
      .toBe("https://wa.me/917096177568?text=Hi%2C%20I'd%20like%20help%20%26%20advice%0AThanks");
  });
});
