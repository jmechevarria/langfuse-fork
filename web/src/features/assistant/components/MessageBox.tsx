import { Button } from "@/src/components/ui/button";
import { Textarea } from "@/src/components/ui/textarea";
import { api } from "@/src/utils/api";
import { LoaderIcon } from "lucide-react";
import { useRouter } from "next/router";
import { useState } from "react";

export const MessageBox = ({
  conversationId,
  firstMessage = false,
}: {
  conversationId?: string;
  firstMessage?: boolean;
}) => {
  const [messageContents, setMessageContents] = useState("");
  const utils = api.useUtils();
  const router = useRouter();
  const conversation = conversationId
    ? utils.assistant.getConversation.getData({
        id: conversationId,
      })
    : undefined;

  const mutation = api.assistant.addMessage.useMutation({
    async onMutate() {
      setMessageContents("");
      if (conversationId) {
        // Cancel outgoing refetches for this conversation
        await utils.assistant.getConversation.cancel({ id: conversationId });

        // Optimistically update the cache
        utils.assistant.getConversation.setData(
          { id: conversationId },
          (old) => {
            if (!old) return old;

            return {
              ...old,
              messages: [
                {
                  id: `optimistic-${crypto.randomUUID()}`,
                  conversationId,
                  sender: "assistant",
                  content: "Thinking...",
                  createdAt: new Date(),
                  optimistic: true, // optional flag for UI
                },
                {
                  id: `optimistic-${crypto.randomUUID()}`,
                  conversationId,
                  sender: "user",
                  content: messageContents,
                  createdAt: new Date(),
                },
                ...old.messages,
              ],
            };
          },
        );
      }

      return { conversation };
    },
    onSuccess: (response) => {
      utils.assistant.getConversation.invalidate({ id: conversationId });
      router.push(`/assistant/${response.userMessage.conversationId}`);
      if (firstMessage) utils.assistant.allConversations.invalidate();
    },
    onError() {
      if (conversation && conversationId)
        utils.assistant.getConversation.setData(
          {
            id: conversationId,
          },
          {
            ...conversation,
            messages: conversation.messages.filter(
              (message) => !("optimistic" in message),
            ),
          },
        );
    },
  });

  const handleSendMessage = () => {
    const trimmed = messageContents.trim();
    if (!trimmed) return;

    mutation.mutate({
      conversationId,
      sender: "user",
      content: trimmed,
    });
  };

  return (
    <div className="flex w-8/12 flex-col justify-around gap-4 rounded-xl border p-2">
      <Textarea
        value={messageContents}
        onChange={(e) => setMessageContents(e.currentTarget.value)}
        className="border-none !ring-0"
        placeholder="Shoot"
        style={{ resize: "none" }}
        autoFocus
        onKeyDown={(event) => {
          if (!event.shiftKey && event.code === "Enter") {
            event.preventDefault();
            handleSendMessage();
          }
        }}
        disabled={mutation.isPending}
      />

      <div className="flex justify-end">
        <Button
          onClick={handleSendMessage}
          disabled={!messageContents.trim() || mutation.isPending}
        >
          {mutation.isPending ? (
            <LoaderIcon className="animate-spin" />
          ) : (
            "Send"
          )}
        </Button>
      </div>
    </div>
  );
};
