import LegalPage, { legalMetadata } from "@/components/LegalPage";

export const metadata = legalMetadata("terms-and-conditions");

export default function Page() {
  return <LegalPage slug="terms-and-conditions" />;
}
