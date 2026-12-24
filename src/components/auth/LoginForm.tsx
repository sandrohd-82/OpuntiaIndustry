"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { signInWithPassword, type AuthActionResult } from "@/app/actions/auth";

const initialState: AuthActionResult = { success: false };

export function LoginForm({
  redirectTo = "",
  campo = false,
}: {
  redirectTo?: string;
  campo?: boolean;
}) {
  const router = useRouter();
  const [state, formAction, pending] = useActionState(
    async (_prev: AuthActionResult, formData: FormData) => {
      if (redirectTo) formData.set("redirect", redirectTo);
      return signInWithPassword(formData);
    },
    initialState
  );

  useEffect(() => {
    if (state.success && state.redirectTo) {
      router.push(state.redirectTo);
    }
  }, [state, router]);

  return (
    <form action={formAction} className="space-y-4">
      <div>
        <label htmlFor="email" className="block text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          className={`mt-1 w-full rounded-lg border border-[var(--border)] px-3 outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] ${
            campo ? "py-3 text-base" : "py-2 text-sm"
          }`}
        />
      </div>
      <div>
        <label htmlFor="password" className="block text-sm font-medium">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          className={`mt-1 w-full rounded-lg border border-[var(--border)] px-3 outline-none focus:border-[var(--primary)] focus:ring-1 focus:ring-[var(--primary)] ${
            campo ? "py-3 text-base" : "py-2 text-sm"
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
        {pending ? "Accesso in corso…" : "Continua"}
      </button>
    </form>
  );
}
