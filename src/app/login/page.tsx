import Link from "next/link";
import { headers } from "next/headers";
import { LoginForm } from "@/components/auth/LoginForm";
import { APP_MOBILE_HOME, isSmartphoneUserAgent } from "@/lib/app-mobile/dispositivo";
import { isHaccpCampoPath } from "@/lib/auth/redirect-sicuro";
import { mappaChatDesktopSuApp } from "@/lib/chat/percorsi";
import {
  isOperatorSelfLoginAllowed,
  parseProfileStatoOperativo,
  profileStatoLoginMessage,
} from "@/lib/auth/stato-operativo";

type Props = {
  searchParams: Promise<{ motivo?: string; redirect?: string }>;
};

export default async function LoginPage({ searchParams }: Props) {
  const params = await searchParams;
  const linkScaduto = params.motivo === "link";
  const headerList = await headers();
  const smartphone = isSmartphoneUserAgent(headerList.get("user-agent"));
  const redirectRichiesto = params.redirect ?? "";
  const redirectChat = mappaChatDesktopSuApp(redirectRichiesto);
  const redirectTo = smartphone
    ? isHaccpCampoPath(redirectRichiesto)
      ? redirectRichiesto || APP_MOBILE_HOME
      : (redirectChat ?? APP_MOBILE_HOME)
    : redirectRichiesto;
  const campo = smartphone || isHaccpCampoPath(redirectTo);
  const motivo = params.motivo
    ? parseProfileStatoOperativo(params.motivo)
    : null;
  const locked =
    motivo && !isOperatorSelfLoginAllowed(motivo)
      ? profileStatoLoginMessage(motivo)
      : null;

  if (campo) {
    return (
      <main className="min-h-[100dvh] bg-[#f4f7f5] text-slate-900">
        <header className="bg-[#1b4332] px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] text-white">
          <div className="mx-auto max-w-lg">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-200">
              Opuntia Industry
            </p>
            <h1 className="text-xl font-extrabold">App ufficiale</h1>
            <p className="mt-1 text-sm text-emerald-100/80">
              Area di test. Accesso con email e password del gestionale.
            </p>
            <p className="mt-1 text-[11px] font-bold uppercase tracking-wider text-amber-200">
              Modalità test
            </p>
          </div>
        </header>
        <div className="mx-auto max-w-lg px-4 py-5">
          <div className="rounded-3xl bg-white p-5 shadow-sm">
            {locked ? (
              <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
                {locked}
              </p>
            ) : null}
            <LoginForm redirectTo={redirectTo} campo />
            <p className="mt-4 text-center text-sm">
              <Link href="/recupero-password" className="font-semibold text-[#1b4332]">
                Password dimenticata?
              </Link>
            </p>
            <p className="mt-3 text-center text-sm">
              <Link href="/haccp-installa" className="font-semibold text-[#1b4332]">
                Installa Opuntia Industry
              </Link>
            </p>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="w-full max-w-md rounded-xl border border-[var(--border)] bg-[var(--card)] p-8 shadow-sm">
        <h1 className="text-2xl font-semibold">Accedi</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Dopo la password riceverai un codice via email (secondo fattore).
        </p>
        {linkScaduto ? (
          <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
            Il link del commercialista non è valido, è scaduto oppure è stata
            aperta un&apos;altra pagina. Serve un accesso oppure un link nuovo.
          </p>
        ) : null}
        {locked ? (
          <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
            {locked}
          </p>
        ) : null}
        <div className="mt-6">
          <LoginForm redirectTo={redirectTo} />
        </div>
        <p className="mt-4 text-center text-sm">
          <Link
            href="/recupero-password"
            className="text-[var(--primary)] hover:underline"
          >
            Password dimenticata?
          </Link>
        </p>
        <p className="mt-4 text-center text-sm text-[var(--muted)]">
          <Link href="/" className="hover:text-[var(--foreground)]">
            Torna alla home
          </Link>
        </p>
      </div>
    </main>
  );
}
