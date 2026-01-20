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
  private static chatModel: ChatOpenAI = new ChatOpenAI({
    openAIApiKey: process.env.MIGUEL_OPENAI_TOKEN,
    modelName: "gpt-4o-mini",
    temperature: 0.7,
    streamUsage: false,
  });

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
   * The message is processed asynchronously by the model. In the meantime, the message and/or conversation are created.
   * The model's response is then stored also as a message linked to the conversation, and returned downstream.
   */
  public static async addMessage(
    userId: string,
    content: MessageDomain["content"],
    sender: MessageDomain["sender"],
    conversationId?: string,
  ): Promise<{ userMessage: MessageDomain }> {
    let conversation: ConversationDomain;

    let latestMessages: MessageDomain[] = [];
    if (conversationId) {
      conversation = await prisma.conversation.update({
        where: {
          userId,
          id: conversationId,
        },
        data: {
          messages: {
            create: {
              sender,
              content,
            },
          },
          interactedAt: new Date(),
        },
        include: {
          messages: {
            orderBy: {
              createdAt: "asc",
            },
            take: 20,
          },
        },
      });

      latestMessages = conversation.messages;
    } else {
      {
        conversation = await prisma.conversation.create({
          data: {
            userId,
            messages: {
              create: {
                sender: "user",
                content,
              },
            },
          },
          include: { messages: {} },
        });
      }

      latestMessages = conversation.messages;
    }

    const modelResponse = await this.processUserMessage(latestMessages);

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        sender: "assistant",
        content: modelResponse,
      },
    });

    return {
      userMessage: MessageDomainSchema.parse(latestMessages.at(-1)),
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

  private static async processUserMessage(latestMessages: MessageDomain[]) {
    const completion = await this.chatModel
      .pipe(new StringOutputParser())
      .invoke(
        latestMessages.map((message) => new HumanMessage(message.content)),
      );

    return completion;
  }
}
