import { NoDataOrLoading } from "@/src/components/NoDataOrLoading";
import { MessageBubble } from "@/src/features/assistant/components";
import { api } from "@/src/utils/api";

export const MessagesList = ({ id }: { id: string }) => {
  const {
    data: conversation,
    error,
    isPending,
  } = api.assistant.getConversation.useQuery(
    {
      id,
    },
    {
      staleTime: Infinity,
      gcTime: Infinity,
    },
  );

  return (
    <>
      {isPending ? (
        <NoDataOrLoading isLoading={true} className="m-4" />
      ) : (
        <div className="flex h-full w-full flex-col-reverse gap-2 overflow-y-auto p-2">
          {conversation?.messages.map((message) => (
            <MessageBubble key={message.id} data={message} />
          ))}
        </div>
      )}
      {error && (
        <div className="flex h-64 items-center justify-center">
          <div className="text-destructive">Error: {error.message}</div>
        </div>
      )}
    </>
  );
};
