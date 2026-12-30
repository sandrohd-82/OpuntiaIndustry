import { isNavBranch, type NavItem } from "@/lib/areas/nav-tree";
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

/** Schermi sotto `lg`: hamburger di smartphone e tablet. */
export const APP_MOBILE_MENU_MQ = "(max-width: 1023px)";

const APP_MOBILE_AREE_MENU = new Set(["chat", "produzione"]);

/** Aree visibili nel menu hamburger di smartphone e tablet. */
export function areaVisibileMenuAppMobile(slug: string): boolean {
  return APP_MOBILE_AREE_MENU.has(slug);
}

function filtraVociPronte(
  items: readonly NavItem[],
  vociPronte: readonly AppMobileVoce[]
): NavItem[] {
  const allowed = new Map(vociPronte.map((voce) => [voce.slug, voce]));
  const out: NavItem[] = [];
  for (const item of items) {
    const voce = allowed.get(item.slug);
    if (!voce) continue;
    if (isNavBranch(item) && isAppMobileRamo(voce)) {
      out.push({
        ...item,
        children: filtraVociPronte(item.children, voce.children),
      });
      continue;
    }
    if (!isNavBranch(item) && !isAppMobileRamo(voce)) {
      out.push(item);
    }
  }
  return out;
}

/**
 * Sotto-voci del menu hamburger.
 * Produzione tiene solo Foglio Ingresso MP e i registri HACCP dell'app.
 */
export function filtraSezioniMenuAppMobile(
  areaSlug: string,
  sections: readonly NavItem[]
): NavItem[] {
  if (areaSlug !== "produzione") return [...sections];
  const ramo = APP_MOBILE_AREE_PRONTE.find((area) => area.slug === "produzione");
  if (!ramo) return [];
  return filtraVociPronte(sections, ramo.children);
}

export const APP_MOBILE_SCORCIATOIE: readonly AppMobileFoglia[] = [
  { slug: "oggi", label: "Oggi", href: "/haccp" },
  { slug: "storico", label: "Storico", href: "/haccp/storico" },
  { slug: "lotti", label: "Rintracciabilità lotti", href: "/haccp/lotti" },
  { slug: "sop", label: "Manuale e SOP", href: "/haccp/sop" },
  { slug: "altro", label: "Altro", href: "/haccp/altro" },
];
