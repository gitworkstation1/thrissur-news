import { Suspense } from "react";
import Dashboard from "@/components/admin/Dashboard";

export const dynamic = "force-dynamic";
export const metadata = { title: { absolute: "Territory Manager | Fides Admin" }, robots: { index: false } };

// Same dashboard, opened on Territory Manager
export default function RegionsAdminPage() {
  return <Suspense fallback={null}><Dashboard /></Suspense>;
}
