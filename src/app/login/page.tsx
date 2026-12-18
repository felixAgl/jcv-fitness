"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// There is no standalone login page: login lives in a modal on the home page.
// Old links and typed URLs to /login land on the home page with the modal open.
export default function LoginPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/?login=1");
  }, [router]);

  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="w-12 h-12 border-4 border-accent-cyan border-t-transparent rounded-full animate-spin" />
    </div>
  );
}
