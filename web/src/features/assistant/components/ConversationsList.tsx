import * as React from "react";
import { useState, Fragment } from "react";
import { api, RouterOutputs } from "@/src/utils/api";
import { PlusIcon, TextAlignStart, X } from "lucide-react";
import { Button } from "@/src/components/ui/button";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemGroup,
  ItemSeparator,
  ItemTitle,
} from "@/src/components/ui/item";
import Link from "next/link";
import { useRouter } from "next/router";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/src/components/ui/sheet";

export const ConversationsList = ({
  conversations,
  conversationInFocus,
}: {
  conversations: RouterOutputs["assistant"]["allConversations"]["conversations"];
  conversationInFocus?: string;
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const utils = api.useUtils();
  const router = useRouter();
  const mutation = api.assistant.deleteConversation.useMutation({
    onSuccess: (_, { id }) => {
      utils.assistant.allConversations.invalidate();
      if (!conversationInFocus || conversationInFocus === id)
        router.push("/assistant");
    },
  });

  const handleDeleteConversation = (conversationId: string) => {
    mutation.mutate({
      id: conversationId,
    });
  };

  const ListContents = () => (
    <>
      <ItemGroup>
        <Link href={"/assistant"}>
          <Item size="sm">
            <ItemContent className="gap-1">
              <ItemTitle>NEW CHAT</ItemTitle>
            </ItemContent>
            <ItemActions>
              <Button variant="link" size="icon" className="rounded-full">
                <PlusIcon />
              </Button>
            </ItemActions>
          </Item>
        </Link>
      </ItemGroup>

      <ItemGroup>
        {conversations.map((conversation, index) => (
          <Fragment key={conversation.id}>
            <Link
              href={`/assistant/${conversation.id}`}
              onClick={() => setIsExpanded(false)}
            >
              <Item className="flex gap-1 p-1 ps-2">
                <ItemContent className="w-8/12 gap-1">
                  <ItemTitle className="block w-full overflow-hidden text-ellipsis whitespace-nowrap">
                    {conversation.messages[0].content}
                  </ItemTitle>
                </ItemContent>
                <ItemActions>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full"
                    onClick={(event) => {
                      event.preventDefault();
                      handleDeleteConversation(conversation.id);
                    }}
                    disabled={mutation.isPending}
                    aria-label="Delete conversation"
                  >
                    <X size={14} />
                  </Button>
                </ItemActions>
              </Item>
            </Link>
            {index !== conversations.length - 1 && <ItemSeparator />}
          </Fragment>
        ))}
      </ItemGroup>
    </>
  );

  return (
    <>
      <div className="h-full min-w-72 max-w-72 max-md:hidden">
        <ListContents />
      </div>

      <div className="md:hidden">
        <Sheet modal={true} open={isExpanded} onOpenChange={setIsExpanded}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              aria-label="Open drawer"
            >
              <TextAlignStart className="h-4 w-4" />
            </Button>
          </SheetTrigger>

          <SheetContent
            aria-describedby={undefined}
            side="left"
            className="flex max-h-full min-h-0 w-[240px] flex-col gap-0 overflow-hidden p-0"
          >
            <SheetHeader className="flex min-h-11 flex-row flex-nowrap items-center justify-between bg-header px-2 py-1">
              <SheetTitle className="!mt-0 ml-2 flex min-w-0 flex-row items-center gap-2">
                Conversations
              </SheetTitle>
            </SheetHeader>

            <ListContents />
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
};
