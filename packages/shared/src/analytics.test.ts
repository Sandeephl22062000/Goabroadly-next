import { describe, expect, it } from "vitest";
import { cleanPath, isBot, readUserAgent, visitSource } from "./analytics";

const UA = {
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  android: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36",
  androidTablet: "Mozilla/5.0 (Linux; Android 13; SM-X700) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
  samsung: "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/25.0 Chrome/121.0.0.0 Mobile Safari/537.36",
  ipadOld: "Mozilla/5.0 (iPad; CPU OS 16_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Mobile/15E148 Safari/604.1",
  mac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15",
  windowsEdge: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36 Edg/126.0.0.0",
  windowsFirefox: "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:128.0) Gecko/20100101 Firefox/128.0",
  iphoneChrome: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/126.0 Mobile/15E148 Safari/604.1",
};

describe("readUserAgent", () => {
  it.each([
    ["iphone", "MOBILE", "Safari", "iOS"],
    ["android", "MOBILE", "Chrome", "Android"],
    ["androidTablet", "TABLET", "Chrome", "Android"],
    ["samsung", "MOBILE", "Samsung Internet", "Android"],
    ["ipadOld", "TABLET", "Safari", "iOS"],
    ["mac", "DESKTOP", "Safari", "macOS"],
    ["windowsEdge", "DESKTOP", "Edge", "Windows"],
    ["windowsFirefox", "DESKTOP", "Firefox", "Windows"],
    ["iphoneChrome", "MOBILE", "Chrome", "iOS"],
  ] as const)("reads %s", (k, device, browser, os) => expect(readUserAgent(UA[k])).toEqual({ device, browser, os }));
  it("tells a new iPad (which says it is a Mac) by its touch screen", () => {
    expect(readUserAgent(UA.mac, 5)).toEqual({ device: "TABLET", browser: "Safari", os: "iOS" });
  });
});

describe("isBot", () => {
  it.each([
    "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/126.0.0.0 Safari/537.36",
    "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
    "WhatsApp/2.23.20.0 A",
    "curl/8.4.0",
    "",
  ])("drops %s", ua => expect(isBot(ua)).toBe(true));
  it("keeps people", () => Object.values(UA).forEach(ua => expect(isBot(ua)).toBe(false)));
});

describe("visitSource", () => {
  it("names well-known sites and keeps other hosts", () => {
    expect(visitSource("https://www.google.co.in/", null, "www.goabroadly.in")).toBe("Google");
    expect(visitSource("https://l.instagram.com/?u=x", null, "www.goabroadly.in")).toBe("Instagram");
    expect(visitSource("https://t.co/abc", null, "www.goabroadly.in")).toBe("X (Twitter)");
    expect(visitSource("https://www.studyportal.example/list", null, "www.goabroadly.in")).toBe("studyportal.example");
  });
  it("prefers the campaign tag, and calls no referrer Direct", () => {
    expect(visitSource("https://www.google.com/", "Newsletter", "www.goabroadly.in")).toBe("Newsletter");
    expect(visitSource("", null, "www.goabroadly.in")).toBe("Direct");
    expect(visitSource("not a url", null, "www.goabroadly.in")).toBe("Direct");
  });
  it("gives no source to links within the site", () => {
    expect(visitSource("https://goabroadly.in/services", null, "www.goabroadly.in")).toBeNull();
    expect(visitSource("http://localhost:3000/", null, "localhost:3000")).toBeNull();
  });
});

describe("cleanPath", () => {
  it("drops the query and hash", () => {
    expect(cleanPath("/services?utm_source=x#visa")).toBe("/services");
    expect(cleanPath("contact")).toBe("/contact");
  });
});
