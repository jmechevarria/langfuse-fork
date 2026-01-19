import { z } from "zod/v4";

export const MessageDomainSchema = z.object({
  id: z.string(),
  conversationId: z.string(),
  sender: z.enum(["user", "assistant"]),
  content: z.string(),
  createdAt: z.date(),
});

// Define the conversation domain object
export const ConversationDomainSchema = z.object({
  id: z.string(),
  userId: z.string().nullable(),
  startedAt: z.date(),
  interactedAt: z.date(),
  messages: z.array(MessageDomainSchema).default([]),
});

// Define the conversation list response
export const ConversationListResponseSchema = z.object({
  conversations: z.array(ConversationDomainSchema),
  totalCount: z.number(),
});

// Export types derived from schemas
export type ConversationDomain = z.infer<typeof ConversationDomainSchema>;
export type ConversationListResponse = z.infer<
  typeof ConversationListResponseSchema
>;

export type MessageDomain = z.infer<typeof MessageDomainSchema>;
