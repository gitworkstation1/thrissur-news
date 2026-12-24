import { Suspense } from "react";
import Dashboard from "@/components/admin/Dashboard";

export const dynamic = "force-dynamic";
export const metadata = { title: { absolute: "Dashboard | Fides Admin" }, robots: { index: false } };

export default function DashboardPage() {
  return <Suspense fallback={null}><Dashboard /></Suspense>;
}
