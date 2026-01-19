import { useRouter } from "next/router";
import { api } from "@/src/utils/api";
import { NoDataOrLoading } from "@/src/components/NoDataOrLoading";
import {
  ConversationsList,
  MessagesList,
  MessageBox,
  NewConversation,
} from "@/src/features/assistant/components";

export const ConversationMain = () => {
  const router = useRouter();
  const conversationId = router.query.conversationId as string | undefined;

  const {
    data: allConversationsResponse,
    error,
    isPending,
  } = api.assistant.allConversations.useQuery(undefined, {
    staleTime: Infinity,
    gcTime: Infinity,
  });

  return (
    <div className="relative flex h-full">
      {isPending && <NoDataOrLoading isLoading={true} />}
      {error && (
        <div className="flex h-64 items-center justify-center">
          <div className="text-destructive">Error: {error.message}</div>
        </div>
      )}

      <ConversationsList
        conversations={allConversationsResponse?.conversations || []}
        conversationInFocus={conversationId}
      />

      <div className="flex grow flex-col items-center">
        {conversationId ? (
          <MessagesList id={conversationId as string} />
        ) : (
          <NewConversation />
        )}

        <MessageBox
          conversationId={conversationId as string}
          firstMessage={!conversationId}
        />
      </div>
    </div>
  );
};
