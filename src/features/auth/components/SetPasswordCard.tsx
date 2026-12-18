"use client";

import { useState, type FormEvent } from "react";
import { Check, KeyRound, Loader2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button, Card, CardHeader, CardTitle, CardContent } from "@/shared/components/ui";

const MIN_LENGTH = 6; // Same minimum as /auth/reset-password and the Supabase default.

// Supabase auth error codes a user can hit here, in the app's language.
const ERROR_MESSAGES: Record<string, string> = {
  same_password: "La nueva contraseña debe ser distinta a la actual",
  weak_password: "Esa contraseña es muy débil. Usa una más larga o con números y símbolos",
  reauthentication_needed:
    "Por seguridad, cierra sesión, entra de nuevo con el enlace de tu correo y vuelve a intentarlo",
  session_not_found: "Tu sesión expiró. Entra de nuevo y vuelve a intentarlo",
};

const inputClass =
  "w-full px-4 py-3 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-accent-cyan focus:border-transparent";

/**
 * Lets a signed-in user (e.g. a Reto buyer who only ever used the magic link)
 * create or change a password, so later logins can use email + password.
 */
export function SetPasswordCard() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaved(false);

    if (password.length < MIN_LENGTH) {
      setError(`Usa al menos ${MIN_LENGTH} caracteres`);
      return;
    }
    if (password !== confirm) {
      setError("Las contraseñas no coinciden");
      return;
    }

    setIsSaving(true);
    try {
      const supabase = createClient();
      if (!supabase) throw new Error("No se pudo conectar con el servidor");

      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) {
        throw new Error((updateError.code && ERROR_MESSAGES[updateError.code]) || updateError.message);
      }

      setPassword("");
      setConfirm("");
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo guardar la contraseña");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="w-5 h-5 text-accent-cyan" />
          Contraseña
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <p className="text-gray-400 text-sm">
            Crea o cambia tu contraseña para entrar con tu email sin esperar el enlace.
          </p>
          <div>
            <label htmlFor="newPassword" className="block text-sm font-medium text-gray-300 mb-2">
              Nueva contraseña
            </label>
            <input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="confirmPassword" className="block text-sm font-medium text-gray-300 mb-2">
              Confirmar contraseña
            </label>
            <input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className={inputClass}
            />
          </div>

          {error && (
            <div role="alert" className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-400 text-sm">
              {error}
            </div>
          )}

          {saved && (
            <div
              role="status"
              className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-green-400 text-sm flex items-center gap-2"
            >
              <Check className="w-4 h-4" />
              Contraseña guardada. Ya puedes entrar con tu email y esta contraseña.
            </div>
          )}

          <Button type="submit" disabled={isSaving || !password} className="w-full">
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
                Guardando...
              </>
            ) : (
              "Guardar contraseña"
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
