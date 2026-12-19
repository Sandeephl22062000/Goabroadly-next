import type { Metadata } from "next";
import { RequestListPage, type SearchParams } from "../_requests/list-page";

export const metadata: Metadata = { title: "Enquiries" };

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return <RequestListPage kind="enquiries" searchParams={searchParams} />;
}
