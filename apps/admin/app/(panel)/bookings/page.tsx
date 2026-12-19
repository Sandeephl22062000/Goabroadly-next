import type { Metadata } from "next";
import { RequestListPage, type SearchParams } from "../_requests/list-page";

export const metadata: Metadata = { title: "Consultation bookings" };

export default function Page({ searchParams }: { searchParams: SearchParams }) {
  return <RequestListPage kind="bookings" searchParams={searchParams} />;
}
