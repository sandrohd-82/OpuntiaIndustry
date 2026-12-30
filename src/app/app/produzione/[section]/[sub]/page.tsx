import { notFound, redirect } from "next/navigation";
import { AreaPlaceholder } from "@/components/areas/AreaPlaceholder";
import { AppHeader } from "@/components/layout/AppHeader";
import { FogliInEsecuzioneBoard } from "@/components/produzione/FogliInEsecuzioneBoard";
import { FoglioIngressoMpForm } from "@/components/produzione/FoglioIngressoMpForm";
import { FogliIngressoMpBoard } from "@/components/produzione/FogliIngressoMpBoard";
import { FogliLavorazioneBoard } from "@/components/produzione/FogliLavorazioneBoard";
import { PrelievoMpBoard } from "@/components/produzione/PrelievoMpBoard";
import { CicloProduzioneBoard } from "@/components/produzione/CicloProduzioneBoard";
import { AreeElencoBoard } from "@/components/produzione/AreeElencoBoard";
import { GestioneAreaBoard } from "@/components/produzione/GestioneAreaBoard";
import { ProcessiAttivitaBoard } from "@/components/produzione/ProcessiAttivitaBoard";
import { ProcessiBoard } from "@/components/produzione/ProcessiBoard";
import { OrdiniDaProcessareBoard } from "@/components/amministrazione/OrdiniDaProcessareBoard";
import { ScalettaProduzioneBoard } from "@/components/produzione/ScalettaProduzioneBoard";
import { SchedeOrdiniBoard } from "@/components/produzione/SchedeOrdiniBoard";
import { InAttesaRitiroBoard } from "@/components/produzione/InAttesaRitiroBoard";
import { HaccpLineeGuida } from "@/components/produzione/HaccpLineeGuida";
import { HaccpRoutineBoard } from "@/components/produzione/HaccpRoutineBoard";
import { ControlloProcessiElenco } from "@/components/produzione/ControlloProcessiVista";
import { HaccpRegistroDesktop } from "@/components/haccp-campo/HaccpRegistroDesktop";
import { HACCP_CAMPO_REGISTRI_OPERATIVI, isHaccpCampoTipo } from "@/lib/haccp-campo/tipi";
import { listHaccpRoutineAction } from "@/app/actions/haccp";
import { listHaccpLineeGuidaAction } from "@/app/actions/haccp-linee-guida";
import { Suspense } from "react";
import { requireAreaAccess } from "@/lib/areas/guard";
import { requireFoglioIngressoMpAccess } from "@/lib/produzione/foglio-ingresso-accesso";
import { getFoglioIngressoMpApertoAction } from "@/app/actions/produzione-ingresso-mp";
import { nomeFirmaFoglio } from "@/lib/produzione/foglio-ingresso-sop01";
import { requireOrdiniDaProcessarePageAccess } from "@/lib/auth/ordini-access";
import { resolveProduzioneDynamic } from "../../_resolve";

type Props = {
  params: Promise<{ section: string; sub: string }>;
  searchParams: Promise<{ id?: string; codice?: string; voce?: string }>;
};

export default async function ProduzioneSubPage({ params, searchParams }: Props) {
  const anteprima = await params;
  if (anteprima.section === "foglio-ingresso-mp") {
    await requireFoglioIngressoMpAccess();
  } else {
    await requireAreaAccess("produzione");
  }

  const { section, sub } = await params;
  const query = await searchParams;
  if (section === "processi-e-attivita" && sub === "nuovo-processo") {
    redirect("/app/produzione/processi-e-attivita/elenco-processi");
  }
  if (section === "processi-e-attivita" && sub === "nuova-attivita") {
    redirect("/app/produzione/processi-e-attivita/elenco-attivita");
  }
  if (section === "processi-e-attivita" && sub === "storico-processi") {
    redirect("/app/archivio/produzione/processi-e-attivita/storico-processi");
  }
  if (section === "processi-e-attivita" && sub === "storico-attivita") {
    redirect("/app/archivio/produzione/processi-e-attivita/storico-attivita");
  }
  if (section === "fogli-lavorazione" && sub === "storico") {
    redirect("/app/archivio/produzione/fogli-lavorazione/storico");
  }
  if (section === "fogli-lavorazione" && sub === "lotti-uscita") {
    redirect("/app/strumenti/generatore-lotti");
  }
  if (section === "fogli-lavorazione" && sub === "decifratore") {
    const codice = query.codice?.trim();
    redirect(
      codice
        ? `/app/strumenti/decifratore?codice=${encodeURIComponent(codice)}`
        : "/app/strumenti/decifratore"
    );
  }
  if (section === "strumenti") {
    const codice = query.codice?.trim();
    const dest = `/app/strumenti/${sub}`;
    redirect(
      sub === "decifratore" && codice
        ? `${dest}?codice=${encodeURIComponent(codice)}`
        : dest
    );
  }
  const page = await resolveProduzioneDynamic([section, sub]);
  if (!page) notFound();

  if (section === "foglio-ingresso-mp" && sub === "nuovo") {
    const access = await requireFoglioIngressoMpAccess();
    const foglioId =
      query.id &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        query.id
      )
        ? query.id
        : undefined;
    if (!foglioId) {
      const aperto = await getFoglioIngressoMpApertoAction();
      if (aperto.success && aperto.id) {
        redirect(`/app/produzione/foglio-ingresso-mp/nuovo?id=${aperto.id}`);
      }
    }
    return (
      <>
        <AppHeader title={page.label} subtitle={page.description} />
        <div className="p-6">
          <FoglioIngressoMpForm
            firmatarioNome={nomeFirmaFoglio({
              first_name: access.auth.profile.first_name,
              last_name: access.auth.profile.last_name,
              full_name: access.auth.profile.full_name,
              email: access.auth.email,
            })}
            foglioId={foglioId}
          />
        </div>
      </>
    );
  }

  if (section === "foglio-ingresso-mp" && sub === "aperti") {
    return (
      <>
        <AppHeader title={page.label} subtitle={page.description} />
        <div className="p-6">
          <FogliIngressoMpBoard />
        </div>
      </>
    );
  }

  if (section === "foglio-ingresso-mp" && sub === "storico") {
    return (
      <>
        <AppHeader title={page.label} subtitle={page.description} />
        <div className="p-6">
          <FogliIngressoMpBoard storico />
        </div>
      </>
    );
  }

  if (section === "fogli-lavorazione" && sub === "nuovo") {
    return (
      <>
        <AppHeader title={page.label} subtitle={page.description} />
        <div className="p-6">
          <FogliLavorazioneBoard startCreate />
        </div>
      </>
    );
  }

  if (section === "processi-e-attivita" && sub === "elenco-processi") {
    return (
      <>
        <AppHeader title={page.label} subtitle={page.description} />
        <div className="p-6">
          <ProcessiBoard />
        </div>
      </>
    );
  }

  if (section === "processi-e-attivita" && sub === "elenco-attivita") {
    return (
      <>
        <AppHeader title={page.label} subtitle={page.description} />
        <div className="p-6">
          <ProcessiAttivitaBoard />
        </div>
      </>
    );
  }

  if (section === "fogli-lavorazione" && sub === "in-esecuzione") {
    return (
      <>
        <AppHeader title={page.label} subtitle={page.description} />
        <div className="p-6">
          <FogliInEsecuzioneBoard />
          <PrelievoMpBoard />
          <CicloProduzioneBoard />
        </div>
      </>
    );
  }

  if (section === "ordini" && sub === "da-processare") {
    await requireOrdiniDaProcessarePageAccess();
    return (
      <>
        <AppHeader title={page.label} subtitle={page.description} />
        <div className="p-6">
          <OrdiniDaProcessareBoard />
        </div>
      </>
    );
  }

  if (section === "ordini" && sub === "in-attesa-ritiro") {
    return (
      <>
        <AppHeader title={page.label} subtitle={page.description} />
        <div className="p-6">
          <InAttesaRitiroBoard />
        </div>
      </>
    );
  }

  if (section === "ordini" && sub === "schede") {
    return (
      <>
        <AppHeader title={page.label} subtitle={page.description} />
        <div className="p-6">
          <Suspense fallback={<p className="text-sm text-slate-500">Caricamento schede…</p>}>
            <SchedeOrdiniBoard />
          </Suspense>
        </div>
      </>
    );
  }

  if (section === "ordini" && sub === "scaletta") {
    return (
      <>
        <AppHeader title={page.label} subtitle={page.description} />
        <div className="p-6">
          <ScalettaProduzioneBoard />
        </div>
      </>
    );
  }

  if (section === "controlli-haccp" && sub === "linee-guida") {
    const guida = await listHaccpLineeGuidaAction();
    return (
      <>
        <AppHeader title={page.label} subtitle={page.description} />
        <div className="p-6">
          {guida.success ? (
            <HaccpLineeGuida sezioni={guida.sezioni} fornitori={guida.fornitori} />
          ) : (
            <p className="text-sm text-red-700">{guida.error}</p>
          )}
        </div>
      </>
    );
  }

  if (section === "controlli-haccp" && sub === "routine") {
    const routine = await listHaccpRoutineAction();
    return (
      <>
        <AppHeader title={page.label} subtitle={page.description} />
        <div className="p-6">
          {routine.success ? (
            <HaccpRoutineBoard
              categorie={routine.categorie}
              voci={routine.voci}
              voceId={query.voce}
            />
          ) : (
            <p className="text-sm text-red-700">{routine.error}</p>
          )}
        </div>
      </>
    );
  }

  if (section === "controlli-haccp" && sub === "controllo-processi") {
    return (
      <>
        <AppHeader title={page.label} subtitle={page.description} />
        <div className="p-6">
          <ControlloProcessiElenco />
        </div>
      </>
    );
  }

  if (
    section === "controlli-haccp" &&
    isHaccpCampoTipo(sub) &&
    HACCP_CAMPO_REGISTRI_OPERATIVI.some((registro) => registro.tipo === sub)
  ) {
    return (
      <>
        <AppHeader title={page.label} subtitle={page.description} />
        <div className="p-6">
          <HaccpRegistroDesktop tipo={sub} />
        </div>
      </>
    );
  }

  if (section === "gestione-aree" && sub === "elenco") {
    return (
      <>
        <AppHeader title={page.label} subtitle={page.description} />
        <div className="p-6">
          <AreeElencoBoard />
        </div>
      </>
    );
  }

  if (section === "gestione-aree") {
    return (
      <>
        <AppHeader
          title="Gestione Area"
          subtitle="Impianti, eventi di linea e stato dell’area."
        />
        <div className="p-6">
          <GestioneAreaBoard areaCodice={sub} />
        </div>
      </>
    );
  }

  return (
    <AreaPlaceholder title={page.label} description={page.description} />
  );
}
