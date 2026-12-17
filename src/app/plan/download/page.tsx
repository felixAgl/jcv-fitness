"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// The PDF is generated client-side from the plan view (PlanViewer, "Resumen" tab).
// This route only survives for old links and bookmarks.
export default function DownloadPlanPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/plan/view?tab=resumen");
  }, [router]);
  return null;
}
