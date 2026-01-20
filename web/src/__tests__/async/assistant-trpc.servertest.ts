/** @jest-environment node */

import { pruneDatabase } from "@/src/__tests__/test-utils";
import { prisma } from "@langfuse/shared/src/db";
import { appRouter } from "@/src/server/api/root";
import { createInnerTRPCContext } from "@/src/server/api/trpc";
import type { Session } from "next-auth";
import { AssistantService } from "@langfuse/shared/src/server";

describe("assistant trpc", () => {
  const defaultModelResponse = "Hello, I am the assistant.";

  const projectId = "test-project-id";

  const session: Session = {
    expires: "1",
    user: {
      id: "user-id",
      name: "Test User",
      canCreateOrganizations: true,
      organizations: [
        {
          id: "org-1",
          name: "Test Org",
          role: "OWNER",
          plan: "cloud:hobby",
          cloudConfig: undefined,
          projects: [
            {
              id: projectId,
              role: "ADMIN",
              retentionDays: 30,
              deletedAt: null,
              name: "Test Project",
              metadata: {},
            },
          ],
          aiFeaturesEnabled: false,
          metadata: {},
        },
      ],
      featureFlags: { templateFlag: false, excludeClickhouseRead: true },
      admin: true,
    },
    environment: {} as any,
  };

  const ctx = createInnerTRPCContext({ session, headers: {} });
  const caller = appRouter.createCaller({ ...ctx, prisma });
  jest
    .spyOn(AssistantService as any, "processUserMessage")
    .mockResolvedValue(defaultModelResponse);

  beforeEach(pruneDatabase);

  it("Should list all conversations", async () => {
    await prisma.conversation.create({
      data: {
        id: "convo-id",
        userId: session.user!.id,
        startedAt: new Date(),
        interactedAt: new Date(),
        messages: {
          create: {
            id: "message-id",
            sender: "user",
            content: "Hello",
          },
        },
      },
    });

    const response = await caller.assistant.allConversations();

    expect(response.conversations).toHaveLength(1);
    expect(response.totalCount).toBe(1);
  });

  it("Should add a message to a conversation", async () => {
    const response = await caller.assistant.addMessage({
      content: "Hello",
      sender: "user",
    });
    const conversation = await prisma.conversation.findFirst({
      include: { messages: { orderBy: { createdAt: "asc" } } },
    });
    const { messages } = conversation!;
    expect(response.userMessage.content).toBe("Hello");
    expect(messages[1].content).toBe(defaultModelResponse);
    expect(messages).toHaveLength(2);
  });

  it("Should delete a conversation", async () => {
    const conversation = await prisma.conversation.create({
      data: {
        id: "convo-id",
        userId: session.user!.id,
        startedAt: new Date(),
        interactedAt: new Date(),
        messages: {
          create: {
            id: "message-id",
            sender: "user",
            content: "Hello",
          },
        },
      },
    });

    await caller.assistant.deleteConversation({ id: conversation.id });

    expect(await prisma.conversation.findFirst()).toBeNull();
  });
});
