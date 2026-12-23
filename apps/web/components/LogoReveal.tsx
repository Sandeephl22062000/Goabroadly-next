// The logo reveal on the first page of a visit: the wordmark fades in, the graduation cap drops onto the "o" tilted
// and settles, a thin line draws under it, then the cover slides up (1.6 s in all, app/loader.css "Logo reveal").
// It is server-rendered on every page but hidden; INTRO_SCRIPT (in <head>, before the first paint) shows it by putting
// "ga-intro" on <html> only on the first page of a browser session (sessionStorage; once per page load if storage is
// unavailable), never with reduced motion or on a back/forward visit, and never on the home page, which has its own loader. The page renders underneath, so its content
// paints as usual; the cover only sits over it. Esc, a click or a tap skips it. Pure CSS and a few lines of script, so it
// runs before React has loaded.

/** Milliseconds the reveal lasts, cover slide included. The CSS timings in app/loader.css add up to it. */
export const INTRO_MS = 1600;

export const INTRO_SCRIPT = `(function(){var d=document.documentElement,show=true;
if(location.pathname==="/")return;
try{var n=performance.getEntriesByType("navigation")[0];if(n&&n.type==="back_forward")show=false}catch(e){}
try{if(matchMedia("(prefers-reduced-motion: reduce)").matches)show=false}catch(e){}
try{if(sessionStorage.getItem("ga-intro"))show=false;else sessionStorage.setItem("ga-intro","1")}catch(e){}
if(!show)return;d.classList.add("ga-intro");
var t,end=function(){clearTimeout(t);d.classList.remove("ga-intro","ga-intro-skip");removeEventListener("keydown",key,true)},
skip=function(){if(!d.classList.contains("ga-intro"))return;d.classList.add("ga-intro-skip");clearTimeout(t);t=setTimeout(end,200)},
key=function(e){if(e.key==="Escape")skip()};
t=setTimeout(end,${INTRO_MS});addEventListener("keydown",key,true);
addEventListener("pointerdown",function f(e){if(e.target&&e.target.closest&&e.target.closest(".intro")){skip();removeEventListener("pointerdown",f,true)}},true)})();`;

export default function LogoReveal() {
  // two copies of the wordmark: one with the cap cut out, one with only the cap, which drops onto the "o"
  const word = () => (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- the header's logo file, already cached; no resizing wanted */}
      <img className="intro-d" src="/logo-d.webp" width={480} height={106} alt="" loading="lazy" />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="intro-l" src="/logo-l.webp" width={480} height={106} alt="" loading="lazy" />
    </>
  );
  return (
    <div className="intro" aria-hidden="true">
      <div className="intro-logo">
        <span className="intro-word">{word()}</span>
        <span className="intro-cap">{word()}</span>
        <i className="intro-line" />
      </div>
      <p className="intro-skip">Press Esc to skip</p>
    </div>
  );
}
