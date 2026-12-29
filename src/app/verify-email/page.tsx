import { redirect } from "next/navigation";
import { VerifyEmailForm } from "@/components/auth/VerifyEmailForm";
import { isHaccpCampoPath, safePostLoginRedirect } from "@/lib/auth/redirect-sicuro";
import { getAuthContext, getAuthUser } from "@/lib/auth/session";

type Props = {
  searchParams: Promise<{ redirect?: string }>;
};

function safeAppRedirect(raw: string | undefined): string {
  return safePostLoginRedirect(raw);
}

export default async function VerifyEmailPage({ searchParams }: Props) {
  const user = await getAuthUser();
  if (!user) {
    redirect("/login");
  }

  const params = await searchParams;
  const redirectTo = safeAppRedirect(params.redirect);
  const campo = isHaccpCampoPath(redirectTo);
  const auth = await getAuthContext();
  if (auth?.isSecondFactorVerified) {
    redirect(redirectTo);
  }

  if (campo) {
    return (
      <main className="min-h-[100dvh] bg-[#f4f7f5] text-slate-900">
        <header className="bg-[#1b4332] px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] text-white">
          <div className="mx-auto max-w-lg">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-200">
              Opuntia Industry
            </p>
            <h1 className="text-xl font-extrabold">Verifica email</h1>
            <p className="mt-1 text-sm text-emerald-100/80">
              Inserisci il codice a 6 cifre inviato all&apos;operatore.
            </p>
          </div>
        </header>
        <div className="mx-auto max-w-lg px-4 py-5">
          <div className="rounded-3xl bg-white p-5 shadow-sm">
            <VerifyEmailForm redirectTo={redirectTo} campo />
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--card)] p-8 shadow-sm">
        <h1 className="text-2xl font-semibold">Verifica email</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Ti abbiamo inviato un codice a 6 cifre all&apos;indirizzo email
          dell&apos;operatore. Inseriscilo per completare l&apos;accesso.
        </p>
        <div className="mt-6">
          <VerifyEmailForm redirectTo={redirectTo} />
        </div>
      </div>
    </main>
  );
}
