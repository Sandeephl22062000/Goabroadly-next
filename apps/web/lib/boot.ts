// The page loader on a page opened directly (components/RouteLoader.tsx): this script runs in <head> before the first
// paint and puts "ga-boot" on <html>, so the globe-and-plane overlay covers the page from its very first frame; the
// RouteLoader takes it off once the page and its 3D hero are ready. Not on the home page, which has its own loader.
// A plain module (not the "use client" RouteLoader), so the server layout can read the string.

/** The longest the loader covers a page that is opened directly, whatever is still loading. */
export const BOOT_MAX_MS = 9_000;

export const BOOT_SCRIPT = `(function(){if(location.pathname==="/")return;var d=document.documentElement;d.classList.add("ga-boot");
setTimeout(function(){d.classList.remove("ga-boot","ga-boot-out")},${BOOT_MAX_MS})})();`;
