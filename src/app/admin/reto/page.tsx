"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/features/auth";
import { createClient } from "@/lib/supabase/client";
import { RETO_NAME, parseEmails } from "@/features/reto";

type Enrollment = { email: string; created_at: string; claimed_at: string | null };

export default function AdminRetoPage() {
  const router = useRouter();
  const { profile, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [rows, setRows] = useState<Enrollment[]>([]);
  const [text, setText] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isAuthLoading) return;
    if (!isAuthenticated) router.push("/");
    else if (profile && !profile.is_trainer) router.push("/dashboard");
  }, [isAuthLoading, isAuthenticated, profile, router]);

  const load = useCallback(async () => {
    const supabase = createClient();
    if (!supabase) return;
    const { data, error } = await supabase
      .from("reto_enrollments")
      .select("email, created_at, claimed_at")
      .order("created_at", { ascending: false });
    if (error) setMessage(`Error cargando inscritos: ${error.message}`);
    else setRows((data ?? []) as Enrollment[]);
  }, []);

  useEffect(() => {
    if (profile?.is_trainer) load();
  }, [profile?.is_trainer, load]);

  const enroll = async () => {
    const { valid, invalid } = parseEmails(text);
    if (valid.length === 0) {
      setMessage("Pega al menos un correo válido.");
      return;
    }
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase
      .from("reto_enrollments")
      .upsert(valid.map((email) => ({ email, created_by: profile?.id })), { onConflict: "email", ignoreDuplicates: true });
    setBusy(false);
    if (error) {
      setMessage(`Error: ${error.message}`);
      return;
    }
    setText(invalid.join("\n"));
    setMessage(
      `${valid.length} correo(s) inscritos.` + (invalid.length ? ` Revisa estos, no parecen correos: ${invalid.join(", ")}` : "")
    );
    load();
  };

  const remove = async (email: string) => {
    const supabase = createClient();
    if (!supabase) return;
    const { error } = await supabase.from("reto_enrollments").delete().eq("email", email);
    if (error) setMessage(`Error: ${error.message}`);
    else load();
  };

  if (isAuthLoading || !isAuthenticated || !profile?.is_trainer) return null;

  const claimed = rows.filter((r) => r.claimed_at).length;

  return (
    <div className="min-h-screen bg-black py-8 px-4">
      <div className="max-w-3xl mx-auto">
        <Link href="/dashboard" className="text-gray-400 hover:text-white">← Volver</Link>
        <h1 className="mt-4 text-2xl font-bold text-white">{RETO_NAME} · inscritos</h1>
        <p className="mt-1 text-gray-400 text-sm">
          Pega los correos de quienes ya pagaron. Al entrar a la app con ese correo tienen acceso completo hasta el 17 de febrero.
        </p>

        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={6}
          placeholder={"ana@correo.com\npedro@correo.com"}
          className="mt-4 w-full rounded-lg border border-gray-700 bg-gray-900 p-3 text-white"
        />
        <button
          type="button"
          onClick={enroll}
          disabled={busy}
          className="mt-3 rounded-lg bg-accent-cyan px-5 py-3 font-bold text-black disabled:opacity-50"
        >
          {busy ? "Inscribiendo..." : "Inscribir"}
        </button>
        {message && <p className="mt-3 text-sm text-gray-300">{message}</p>}

        <p className="mt-8 text-white">
          {rows.length} inscritos · {claimed} ya entraron a la app
        </p>
        <ul className="mt-3 divide-y divide-gray-800 rounded-lg border border-gray-800">
          {rows.map((r) => (
            <li key={r.email} className="flex items-center justify-between p-3 text-sm">
              <span className="text-white">{r.email}</span>
              <span className="flex items-center gap-4">
                <span className={r.claimed_at ? "text-accent-cyan" : "text-gray-500"}>
                  {r.claimed_at ? "Activo" : "Pendiente"}
                </span>
                {!r.claimed_at && (
                  <button type="button" onClick={() => remove(r.email)} className="text-gray-500 hover:text-white">
                    Quitar
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
