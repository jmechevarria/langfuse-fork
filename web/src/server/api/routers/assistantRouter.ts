import { z } from "zod/v4";
import {
  authenticatedProcedure,
  createTRPCRouter,
} from "@/src/server/api/trpc";
import { TRPCError } from "@trpc/server";
import { AssistantService } from "@langfuse/shared/src/server";
import { paginationZod, orderBy } from "@langfuse/shared";

const ListConversationsInput = z
  .object({
    ...paginationZod,
    orderBy: orderBy,
  })
  .optional();

const GetConversationInput = z.object({
  id: z.string(),
});

const AddMessageInput = z.object({
  conversationId: z.string().optional(),
  sender: z.enum(["user", "assistant"]),
  content: z.string(),
});

const DeleteConversationInput = z.object({
  id: z.string(),
});

export const assistantRouter = createTRPCRouter({
  allConversations: authenticatedProcedure
    .input(ListConversationsInput)
    .query(async ({ ctx, input }) => {
      const result = await AssistantService.listConversations({
        userId: ctx.session.user.id,
        limit: input?.limit,
        page: input?.page,
        orderBy: input?.orderBy,
      });

      return result;
    }),

  getConversation: authenticatedProcedure
    .input(GetConversationInput)
    .query(async ({ ctx, input }) => {
      const conversation = await AssistantService.getConversation(
        ctx.session.user.id,
        input.id,
      );

      if (!conversation) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Conversation not found",
        });
      }

      return conversation;
    }),

  addMessage: authenticatedProcedure
    .input(AddMessageInput)
    .mutation(async ({ ctx, input }) => {
      const message = await AssistantService.addMessage(
        ctx.session.user.id,
        input.content,
        input.sender,
        input.conversationId,
      );

      return message;
    }),

  deleteConversation: authenticatedProcedure
    .input(DeleteConversationInput)
    .mutation(async ({ ctx, input }) => {
      console.log("useddd", ctx.session.user.id, input.id);
      await AssistantService.deleteConversation(ctx.session.user.id, input.id);

      return { success: true };
    }),
});
