"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  AuthErrorCard,
  classifyAuthError,
  type AuthErrorInfo,
} from "@/features/auth/components/AuthErrorCard";

function CallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [error, setError] = useState<AuthErrorInfo | null>(null);

  useEffect(() => {
    const goToApp = () => {
      // Check for stored redirect URL
      const redirectTo = localStorage.getItem("auth_redirect") || "/dashboard";
      localStorage.removeItem("auth_redirect");
      router.replace(redirectTo);
    };

    const handleCallback = async () => {
      // Email templates link to {{ .RedirectTo }} (this page) with a token_hash,
      // so staging and prod each keep their own origin. Verification lives on
      // /auth/confirm, which works in any browser.
      if (searchParams.get("token_hash")) {
        router.replace(`/auth/confirm?${searchParams.toString()}`);
        return;
      }

      const supabase = createClient();
      if (!supabase) {
        setError({ type: "generic", message: "Supabase not initialized" });
        return;
      }

      const code = searchParams.get("code");
      const errorParam = searchParams.get("error");
      const errorDescription = searchParams.get("error_description");

      if (errorParam) {
        setError(classifyAuthError(errorDescription || errorParam));
        return;
      }

      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          // detectSessionInUrl may have already exchanged this code during client
          // init, which consumes the verifier and makes this second exchange fail.
          // If a session exists, the login worked: do not show an error.
          const { data } = await supabase.auth.getSession();
          if (data?.session) {
            goToApp();
            return;
          }
          setError(classifyAuthError(error.message));
          return;
        }
      }

      goToApp();
    };

    handleCallback();
  }, [router, searchParams]);

  if (error) {
    return <AuthErrorCard error={error} />;
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center">
      <div className="text-center">
        <div className="w-12 h-12 border-4 border-accent-cyan border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-gray-400">Verificando autenticacion...</p>
      </div>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-black flex items-center justify-center">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-accent-cyan border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-gray-400">Cargando...</p>
          </div>
        </div>
      }
    >
      <CallbackContent />
    </Suspense>
  );
}
