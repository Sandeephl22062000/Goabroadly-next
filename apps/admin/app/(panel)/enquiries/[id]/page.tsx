import type { Metadata } from "next";
import { RequestDetailPage } from "../../_requests/detail-page";

export const metadata: Metadata = { title: "Enquiry" };

export default function Page({ params }: { params: Promise<{ id: string }> }) {
  return <RequestDetailPage kind="enquiries" params={params} />;
}
