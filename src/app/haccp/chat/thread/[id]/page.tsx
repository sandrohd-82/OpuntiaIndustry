import { redirect } from "next/navigation";

export default async function AppChatThreadPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/app/chat/thread/${id}`);
}
