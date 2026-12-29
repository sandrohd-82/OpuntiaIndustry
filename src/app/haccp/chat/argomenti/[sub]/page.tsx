import { redirect } from "next/navigation";

export default async function AppChatArgomentiPage({
  params,
}: {
  params: Promise<{ sub: string }>;
}) {
  const { sub } = await params;
  redirect(`/app/chat/argomenti/${sub}`);
}
