import { ChatTopicThreadBoard } from "@/components/chat/ChatTopicThreadBoard";
import { requireAppChatAccess } from "@/lib/app-mobile/accesso-chat";
import { isAdminLikeProfile } from "@/lib/auth/roles";

type Props = { params: Promise<{ id: string }> };

export default async function AppChatArgomentoPage({ params }: Props) {
  const { auth } = await requireAppChatAccess();
  const { id } = await params;
  return (
    <div className="flex min-h-[calc(100dvh-11rem)] flex-1 flex-col">
      <ChatTopicThreadBoard
        userId={auth.userId}
        topicId={id}
        isAdmin={isAdminLikeProfile(auth.profile)}
      />
    </div>
  );
}
