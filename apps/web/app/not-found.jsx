import Hero from "@/components/Hero";
import { Cta } from "@/components/Blocks";
import ThemeSync from "@/components/ThemeSync";

export default function NotFound() {
  return <><ThemeSync /><Hero solo kicker="Page not found" title="This page took a different flight" lead="The page you were looking for doesn't exist. Try the menu, or start with a free consultation." /><Cta /></>;
}
