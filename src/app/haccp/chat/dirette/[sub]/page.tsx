import { redirect } from "next/navigation";

export default async function AppChatDirettePage({
  params,
}: {
  params: Promise<{ sub: string }>;
}) {
  const { sub } = await params;
  redirect(`/app/chat/dirette/${sub}`);
}
