import Link from "next/link";
import { signOut } from "@/app/actions/auth";

export default function AccessoAppNegatoPage() {
  return (
    <main className="min-h-[100dvh] bg-[#f4f7f5] px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-lg rounded-3xl bg-white p-5 shadow-sm">
        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-emerald-800">
          Opuntia Industry
        </p>
        <h1 className="mt-1 text-xl font-extrabold">Accesso non abilitato</h1>
        <p className="mt-2 text-sm text-slate-600">
          Questo profilo non può aprire l&apos;app ufficiale. Serve l&apos;area
          Produzione, Magazzino, Amministrazione oppure Chat.
        </p>
        <form action={signOut} className="mt-4">
          <button
            type="submit"
            className="w-full rounded-2xl bg-[#1b4332] py-3 text-sm font-extrabold text-white"
          >
            Esci
          </button>
        </form>
        <p className="mt-3 text-center text-sm">
          <Link href="/login?redirect=/haccp" className="font-semibold text-[#1b4332]">
            Torna al login
          </Link>
        </p>
      </div>
    </main>
  );
}
