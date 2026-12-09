import LegalPage, { legalMetadata } from "@/components/LegalPage";

export const metadata = legalMetadata("cookie-policy");

export default function Page() {
  return <LegalPage slug="cookie-policy" />;
}
