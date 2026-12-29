import { redirect } from "next/navigation";

export default async function HaccpFoglioIngressoNuovoPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const query = await searchParams;
  const id = query.id?.trim();
  redirect(
    id
      ? `/app/produzione/foglio-ingresso-mp/nuovo?id=${encodeURIComponent(id)}`
      : "/app/produzione/foglio-ingresso-mp/nuovo"
  );
}
