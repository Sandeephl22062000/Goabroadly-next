// What a page view says about its visitor, read from the browser's user-agent string and the referrer. Pure functions,
// used by the site's /api/track (to classify a view before storing it) and by the admin (for labels).

export const DEVICE_TYPES = ["MOBILE", "DESKTOP", "TABLET"] as const;
export type DeviceTypeKey = (typeof DEVICE_TYPES)[number];
export const DEVICE_LABEL: Record<DeviceTypeKey, string> = { MOBILE: "Mobile", DESKTOP: "Desktop", TABLET: "Tablet" };

// crawlers, link previews, monitors and scripts: never counted
const BOT = /bot|crawl|spider|slurp|archiver|bingpreview|mediapartners|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|facebookexternalhit|embedly|preview|whatsapp|telegram|skype|discord|curl|wget|python|httpclient|okhttp|axios|node-fetch|go-http|java\/|libwww|scrapy|phantom|puppeteer|selenium/i;
export const isBot = (ua: string): boolean => !ua || ua.length < 20 || BOT.test(ua);

export type VisitorAgent = { device: DeviceTypeKey; browser: string; os: string };

/**
 * Device, browser and system from a user-agent string. `touchPoints` is the page's navigator.maxTouchPoints: iPads
 * present themselves as a Mac, and only a touch screen tells them apart.
 */
export function readUserAgent(ua: string, touchPoints = 0): VisitorAgent {
  const ipadAsMac = /Macintosh/.test(ua) && touchPoints > 1;
  const tablet = ipadAsMac || /iPad|Tablet|PlayBook|Silk|Kindle|Nexus (7|9|10)/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua));
  const mobile = !tablet && /Mobi|iPhone|iPod|Android.*Mobile|Windows Phone|BlackBerry|Opera Mini|IEMobile/i.test(ua);

  const os =
    /Windows NT/i.test(ua) ? "Windows"
      : /Android/i.test(ua) ? "Android"
        : /iPhone|iPad|iPod/i.test(ua) || ipadAsMac ? "iOS"
          : /CrOS/i.test(ua) ? "ChromeOS"
            : /Mac OS X|Macintosh/i.test(ua) ? "macOS"
              : /Linux/i.test(ua) ? "Linux"
                : "Other";

  const browser =
    /Edg(e|A|iOS)?\//.test(ua) ? "Edge"
      : /OPR\/|Opera/.test(ua) ? "Opera"
        : /SamsungBrowser/.test(ua) ? "Samsung Internet"
          : /Firefox\/|FxiOS/.test(ua) ? "Firefox"
            : /Chrome\/|CriOS/.test(ua) ? "Chrome"
              : /Safari\//.test(ua) && /Version\//.test(ua) ? "Safari"
                : "Other";

  return { device: tablet ? "TABLET" : mobile ? "MOBILE" : "DESKTOP", browser, os };
}

// well-known referrers by the end of their host name, shown by name
const KNOWN_SOURCES: [RegExp, string][] = [
  [/(^|\.)google\.[a-z.]+$/, "Google"],
  [/(^|\.)bing\.com$/, "Bing"],
  [/(^|\.)yahoo\.[a-z.]+$/, "Yahoo"],
  [/(^|\.)duckduckgo\.com$/, "DuckDuckGo"],
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/, "Facebook"],
  [/(^|\.)instagram\.com$/, "Instagram"],
  [/(^|\.)(linkedin\.com|lnkd\.in)$/, "LinkedIn"],
  [/(^|\.)(t\.co|twitter\.com|x\.com)$/, "X (Twitter)"],
  [/(^|\.)(youtube\.com|youtu\.be)$/, "YouTube"],
  [/(^|\.)(whatsapp\.com|wa\.me)$/, "WhatsApp"],
  [/(^|\.)chatgpt\.com$/, "ChatGPT"],
];

/**
 * Where a visit came from: the campaign's utm_source if the link had one, else the referring site by name or host,
 * else "Direct" (typed in, a bookmark, or an app that sends no referrer). Links within the site count as no source.
 */
export function visitSource(referrer: string, utmSource: string | null, siteHost: string): string | null {
  const utm = utmSource?.trim().toLowerCase().replace(/[^a-z0-9 ._-]/g, "").slice(0, 40);
  if (utm) return utm.charAt(0).toUpperCase() + utm.slice(1);
  if (!referrer) return "Direct";
  let host: string;
  try {
    host = new URL(referrer).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "Direct";
  }
  if (!host || host === siteHost.toLowerCase().replace(/^www\./, "").replace(/:\d+$/, "")) return null;
  return KNOWN_SOURCES.find(([re]) => re.test(host))?.[1] ?? host.slice(0, 60);
}

/** A path as stored: no query or hash, at most 200 characters, always starting with "/". */
export function cleanPath(path: string): string {
  const p = path.split(/[?#]/)[0] ?? "/";
  return (p.startsWith("/") ? p : `/${p}`).slice(0, 200);
}
