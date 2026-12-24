"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  sendEmailOtp,
  verifyEmailOtp,
  type AuthActionResult,
} from "@/app/actions/auth";

const initialState: AuthActionResult = { success: false };

type Props = {
  redirectTo: string;
  campo?: boolean;
};

export function VerifyEmailForm({ redirectTo, campo = false }: Props) {
  const router = useRouter();
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  const [state, formAction, pending] = useActionState(
    async (_prev: AuthActionResult, formData: FormData) => {
      formData.set("redirect", redirectTo);
      return verifyEmailOtp(formData);
    },
    initialState
  );

  useEffect(() => {
    if (state.success && state.redirectTo) {
      router.push(state.redirectTo);
    }
  }, [state, router]);

  async function handleResend() {
    setResendMessage(null);
    const result = await sendEmailOtp();
    if (result.success) {
      setResendMessage("Nuovo codice inviato. Controlla la casella email.");
    } else if (result.error) {
      setResendMessage(result.error);
    }
  }

  return (
    <div className="space-y-4">
      <form action={formAction} className="space-y-4">
        <input type="hidden" name="redirect" value={redirectTo} />
        <div>
          <label htmlFor="otp" className="block text-sm font-medium">
            Codice di verifica
          </label>
          <input
            id="otp"
            name="otp"
            type="text"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            autoComplete="one-time-code"
            required
            placeholder="000000"
            className={`mt-1 w-full rounded-lg border border-[var(--border)] px-3 text-center tracking-[0.3em] outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] ${
              campo ? "py-3 text-2xl" : "py-2 text-lg"
            }`}
          />
        </div>
        {state.error && (
          <p className="text-sm text-red-600" role="alert">
            {state.error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className={`w-full rounded-lg font-medium text-white disabled:opacity-60 ${
            campo
              ? "bg-[#1b4332] py-3.5 text-base font-extrabold"
              : "bg-[var(--primary)] py-2.5 text-sm hover:bg-[var(--primary-hover)]"
          }`}
        >
          {pending ? "Verifica…" : "Conferma accesso"}
        </button>
      </form>
      <button
        type="button"
        onClick={handleResend}
        className="w-full text-sm text-[var(--primary)] hover:underline"
      >
        Invia di nuovo il codice
      </button>
      {resendMessage && (
        <p className="text-center text-xs text-[var(--muted)]">{resendMessage}</p>
      )}
    </div>
  );
}
