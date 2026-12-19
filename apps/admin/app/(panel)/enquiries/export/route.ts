import { requestExport } from "@/lib/request-export";

// the list as an Excel, PDF or CSV report (?format=xlsx|pdf|csv), with the list's filters
export const GET = requestExport("enquiries");
