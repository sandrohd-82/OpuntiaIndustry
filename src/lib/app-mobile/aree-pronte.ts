import { HACCP_CAMPO_REGISTRI_OPERATIVI } from "@/lib/haccp-campo/tipi";

export type AppMobileFoglia = {
  slug: string;
  label: string;
  href: string;
};

export type AppMobileRamo = {
  slug: string;
  label: string;
  children: readonly AppMobileVoce[];
};

export type AppMobileVoce = AppMobileFoglia | AppMobileRamo;

export function isAppMobileRamo(voce: AppMobileVoce): voce is AppMobileRamo {
  return "children" in voce;
}

/**
 * Aree visibili nell'app ufficiale smartphone.
 * Aggiungere una voce solo quando esiste la grafica telefono.
 */
export const APP_MOBILE_AREE_PRONTE: readonly AppMobileRamo[] = [
  {
    slug: "produzione",
    label: "Produzione",
    children: [
      {
        slug: "foglio-ingresso-mp",
        label: "Foglio Ingresso MP",
        children: [
          {
            slug: "nuovo",
            label: "Nuovo",
            href: "/app/produzione/foglio-ingresso-mp/nuovo",
          },
          {
            slug: "aperti",
            label: "Aperti",
            href: "/app/produzione/foglio-ingresso-mp/aperti",
          },
          {
            slug: "storico",
            label: "Storico",
            href: "/app/produzione/foglio-ingresso-mp/storico",
          },
        ],
      },
      {
        slug: "controlli-haccp",
        label: "Controlli e HACCP",
        children: HACCP_CAMPO_REGISTRI_OPERATIVI.map((registro) => ({
          slug: registro.tipo,
          label: registro.titolo,
          href: `/app/produzione/controlli-haccp/${registro.tipo}`,
        })),
      },
    ],
  },
];

export const APP_MOBILE_SCORCIATOIE: readonly AppMobileFoglia[] = [
  { slug: "oggi", label: "Oggi", href: "/haccp" },
  { slug: "storico", label: "Storico", href: "/haccp/storico" },
  { slug: "lotti", label: "Rintracciabilità lotti", href: "/haccp/lotti" },
  { slug: "sop", label: "Manuale e SOP", href: "/haccp/sop" },
  { slug: "altro", label: "Altro", href: "/haccp/altro" },
];
