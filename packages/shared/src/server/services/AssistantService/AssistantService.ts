import { prisma } from "../../../db";
import { InternalServerError, type OrderByState } from "../../..";
import {
  ConversationDomain,
  ConversationListResponse,
  ConversationDomainSchema,
  MessageDomain,
  MessageDomainSchema,
  ConversationListResponseSchema,
} from "./types";
import { ChatOpenAI } from "@langchain/openai";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { HumanMessage } from "@langchain/core/messages";

export class AssistantService {
  /**
   * Retrieves a list of conversations for a given project.
   */
  public static async listConversations(props: {
    userId: string;
    limit?: number;
    page?: number;
    orderBy?: OrderByState;
  }): Promise<ConversationListResponse> {
    const { userId, limit, page, orderBy } = props;

    const skip = page && limit ? (page - 1) * limit : undefined;
    const take = limit;

    const [conversations, totalCount] = await Promise.all([
      prisma.conversation.findMany({
        where: {
          userId,
        },
        include: {
          messages: {
            where: { sender: "user" },
            orderBy: {
              createdAt: "desc",
            },
            take: 1,
          },
        },
        orderBy: orderBy
          ? [{ [orderBy.column]: orderBy.order.toLowerCase() }]
          : [{ startedAt: "desc" }],
        skip,
        take,
      }),
      prisma.conversation.count({
        where: {
          userId,
        },
      }),
    ]);

    const domainConversations = ConversationListResponseSchema.parse({
      conversations,
      totalCount,
    });

    return domainConversations;
  }

  /**
   * Add message to a conversation
   */
  public static async addMessage(
    userId: string,
    content: MessageDomain["content"],
    sender: MessageDomain["sender"],
    conversationId?: string,
  ): Promise<{ userMessage: MessageDomain; llmResponse: string }> {
    let userMessage, conversation;

    if (conversationId) {
      conversation = await prisma.conversation.update({
        where: {
          userId,
          id: conversationId,
        },
        data: {
          interactedAt: new Date(),
        },
      });

      userMessage = await prisma.message.create({
        data: {
          conversationId,
          sender,
          content,
        },
      });
    } else {
      userMessage = await prisma.$transaction(async (tx) => {
        conversation = await tx.conversation.create({
          data: {
            userId,
          },
        });

        return await tx.message.create({
          data: {
            conversationId: conversation.id,
            sender: "user",
            content,
          },
        });
      });
    }

    if (!conversation) throw new InternalServerError("Unexpected error");

    const response = await this.processUserMessage(userMessage.content);

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        sender: "assistant",
        content: response,
      },
    });

    return {
      userMessage: MessageDomainSchema.parse(userMessage),
      llmResponse: response,
    };
  }

  /**
   * Gets a conversation by ID.
   */
  public static async getConversation(
    userId: string,
    id: string,
  ): Promise<ConversationDomain | null> {
    const conversation = await prisma.conversation.findFirst({
      where: {
        userId,
        id,
      },
      include: {
        messages: {
          orderBy: {
            createdAt: "desc",
          },
        },
      },
    });

    if (!conversation) {
      return null;
    }

    return ConversationDomainSchema.parse(conversation);
  }

  /**
   * Deletes a conversation.
   */
  public static async deleteConversation(
    userId: string,
    id: string,
  ): Promise<void> {
    await prisma.conversation.delete({
      where: {
        userId,
        id,
      },
    });
  }

  private static async processUserMessage(content: string) {
    const chatModel: ChatOpenAI = new ChatOpenAI({
      openAIApiKey: process.env.MIGUEL_OPENAI_TOKEN,
      modelName: "gpt-4o-mini",
      temperature: 0.7,
      streamUsage: false,
    });

    const completion = await chatModel
      .pipe(new StringOutputParser())
      .invoke([new HumanMessage(content)]);

    return completion;
  }
}
