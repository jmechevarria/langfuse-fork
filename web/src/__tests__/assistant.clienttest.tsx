import "@testing-library/jest-dom";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { api } from "../../src/utils/api";
import {
  MessageBox,
  MessagesList,
  ConversationsList,
} from "@/src/features/assistant/components";
import { useRouter } from "next/router";
import { RouterOutput } from "@/src/utils/types";

jest.mock("next/router", () => ({
  useRouter: jest.fn().mockImplementation(() => ({
    push: jest.fn(),
  })),
}));

const allConversationsInvalidateMock = jest.fn();
const getConversationInvalidateMock = jest.fn();
let addMessageMutateMock: jest.Mock;
let deleteConversationMutateMock: jest.Mock;

jest.mock("../../src/utils/api", () => ({
  api: {
    useUtils: () => ({
      assistant: {
        allConversations: { invalidate: allConversationsInvalidateMock },
        getConversation: {
          getData: jest.fn(),
          cancel: jest.fn(),
          setData: jest.fn(),
          invalidate: getConversationInvalidateMock,
        },
      },
    }),
    assistant: {
      getConversation: {
        useQuery: jest.fn(),
      },
      addMessage: {
        useMutation: jest.fn((opts: any) => {
          addMessageMutateMock = jest.fn(() => {
            opts.onSuccess({
              userMessage: { conversationId: defaultConversationId },
            });
          });

          return {
            mutate: addMessageMutateMock,
            isPending: false,
          };
        }),
      },
      deleteConversation: {
        useMutation: jest.fn((options) => {
          deleteConversationMutateMock = jest.fn(({ id }) => {
            options.onSuccess(undefined, { id });
          });

          return {
            mutate: deleteConversationMutateMock,
            isPending: false,
          };
        }),
      },
    },
  },
}));

const defaultConversationId = "convo-1";
const defaultModelResponse = "Hello, I am the assistant.";

describe("MessageBox", () => {
  it("allows user to type and send a message", async () => {
    const user = userEvent.setup();

    render(<MessageBox conversationId={defaultConversationId} />);

    const textarea = screen.getByPlaceholderText("Shoot");
    const sendButton = screen.getByRole("button", { name: /send/i });

    await user.type(textarea, "Hello assistant");

    expect(sendButton).toBeEnabled();

    await user.click(sendButton);

    expect(getConversationInvalidateMock).toHaveBeenCalled();
    expect(addMessageMutateMock).toHaveBeenCalledWith({
      conversationId: defaultConversationId,
      sender: "user",
      content: "Hello assistant",
    });
  });

  it("disables send button when message is empty", () => {
    render(<MessageBox conversationId={defaultConversationId} />);

    const sendButton = screen.getByRole("button", { name: /send/i });

    expect(sendButton).toBeDisabled();
  });

  it("does not send message with only whitespace", async () => {
    const user = userEvent.setup();

    render(<MessageBox conversationId={defaultConversationId} />);

    const textarea = screen.getByPlaceholderText("Shoot");
    const sendButton = screen.getByRole("button", { name: /send/i });

    await user.type(textarea, "   ");
    await user.click(sendButton);

    expect(addMessageMutateMock).not.toHaveBeenCalled();
  });
});

describe("MessagesList", () => {
  const useQueryMock = api.assistant.getConversation.useQuery as jest.Mock;

  it("renders messages when data is available", () => {
    const messages = [
      { id: "msg-1", content: "Hello", sender: "user", createdAt: new Date() },
      {
        id: "msg-2",
        content: "Hi there",
        sender: "assistant",
        createdAt: new Date(),
      },
    ];

    useQueryMock.mockReturnValue({
      data: { messages },
      isPending: false,
      error: null,
    });

    render(<MessagesList id={defaultConversationId} />);

    expect(screen.getByText("Hello")).toBeInTheDocument();
    expect(screen.getByText("Hi there")).toBeInTheDocument();
  });

  it("renders error state", () => {
    useQueryMock.mockReturnValue({
      data: null,
      isPending: false,
      error: new Error("Failed to fetch"),
    });

    render(<MessagesList id={defaultConversationId} />);

    expect(screen.getByText(/Error: Failed to fetch/i)).toBeInTheDocument();
  });
});

describe("ConversationsList", () => {
  const pushMock = jest.fn();
  (useRouter as jest.Mock).mockReturnValue({ push: pushMock });
  const conversations: RouterOutput["assistant"]["allConversations"]["conversations"] =
    [
      {
        userId: "user-id",
        startedAt: new Date(),
        interactedAt: new Date(),
        id: defaultConversationId,
        messages: [
          {
            content: "Hello",
            id: "msg-1",
            conversationId: defaultConversationId,
            createdAt: new Date(),
            sender: "user",
          },
          {
            content: defaultModelResponse,
            id: "msg-2",
            conversationId: defaultConversationId,
            createdAt: new Date(),
            sender: "assistant",
          },
        ],
      },
    ];

  it("renders list of conversations", () => {
    render(<ConversationsList conversations={conversations} />);

    expect(screen.getByText("Hello")).toBeInTheDocument();
    expect(screen.getByText("NEW CHAT")).toBeInTheDocument();
  });

  it("calls mutate when delete button is clicked", () => {
    render(<ConversationsList conversations={conversations} />);

    const deleteButton = screen.getByLabelText("Delete conversation");
    fireEvent.click(deleteButton);

    expect(deleteConversationMutateMock).toHaveBeenCalledWith({
      id: defaultConversationId,
    });
  });

  it("invalidates cache and pushes route on successful deletion", () => {
    render(
      <ConversationsList
        conversations={conversations}
        conversationInFocus={defaultConversationId}
      />,
    );

    const deleteButton = screen.getByLabelText("Delete conversation");
    fireEvent.click(deleteButton);

    expect(allConversationsInvalidateMock).toHaveBeenCalled();
    expect(pushMock).toHaveBeenCalledWith("/assistant");
  });

  it("opens the Sheet on mobile trigger click", () => {
    render(<ConversationsList conversations={conversations} />);

    const triggerButton = screen.getByLabelText("Open drawer");
    fireEvent.click(triggerButton);

    expect(screen.getByText("Conversations")).toBeInTheDocument();
  });
});
