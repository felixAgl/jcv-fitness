"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import {
  AuthErrorCard,
  classifyAuthError,
  type AuthErrorInfo,
} from "@/features/auth/components/AuthErrorCard";

/**
 * Email link landing page: /auth/confirm?token_hash=...&type=email
 *
 * Verifies the one-time token with verifyOtp, which needs no PKCE code
 * verifier, so the link works in any browser or device. The token is only
 * consumed when the user clicks the button, so mail scanners and click
 * trackers that prefetch the link do not burn it.
 */
function ConfirmContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const tokenHash = searchParams.get("token_hash");
  const type = (searchParams.get("type") || "email") as EmailOtpType;
  const [error, setError] = useState<AuthErrorInfo | null>(
    tokenHash ? null : { type: "generic", message: "El enlace no es valido. Solicita uno nuevo." }
  );
  const [loading, setLoading] = useState(false);

  const onConfirm = async () => {
    if (!tokenHash || loading) return;
    const supabase = createClient();
    if (!supabase) {
      setError({ type: "generic", message: "Supabase not initialized" });
      return;
    }

    setLoading(true);
    const { error: verifyError } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (verifyError) {
      setLoading(false);
      setError(classifyAuthError(verifyError.message));
      return;
    }

    const redirectTo = localStorage.getItem("auth_redirect") || "/dashboard";
    localStorage.removeItem("auth_redirect");
    router.replace(redirectTo);
  };

  if (error) {
    return <AuthErrorCard error={error} />;
  }

  return (
    <div className="min-h-screen bg-black flex items-center justify-center p-4">
      <div className="bg-gray-900 rounded-2xl border border-gray-800 p-8 max-w-md w-full text-center">
        <h2 className="text-xl font-bold text-white mb-2">Iniciar sesion</h2>
        <p className="text-gray-400 mb-6">Toca el boton para entrar a tu cuenta.</p>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="w-full px-6 py-3 bg-accent-cyan text-black font-bold rounded-xl hover:bg-accent-cyan/90 transition-colors disabled:opacity-60"
        >
          {loading ? "Verificando..." : "Confirmar acceso"}
        </button>
      </div>
    </div>
  );
}

export default function AuthConfirmPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-black flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-accent-cyan border-t-transparent rounded-full animate-spin" />
        </div>
      }
    >
      <ConfirmContent />
    </Suspense>
  );
}
