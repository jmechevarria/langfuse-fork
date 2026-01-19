import { RouterOutput } from "@/src/utils/types";

export const MessageBubble = ({
  data,
}: {
  data: RouterOutput["assistant"]["getConversation"]["messages"][number];
}) => {
  const optimisticPlaceholder = "optimistic" in data;
  const containerClasses =
    data.sender === "assistant"
      ? "self-start" + ` ${optimisticPlaceholder ? "" : "bg-blue-400/50"}`
      : "self-end text-end" +
        ` ${optimisticPlaceholder ? "" : "bg-green-500/50"}`;

  return (
    <div
      className={`${containerClasses} flex w-10/12 flex-col rounded-lg p-1 px-3`}
    >
      <span
        className={`${optimisticPlaceholder ? "animate-pulse italic" : ""}`}
      >
        {data.content}
      </span>

      {!optimisticPlaceholder && (
        <span className="text-xs">
          {new Date(data.createdAt).toLocaleString()}
        </span>
      )}
    </div>
  );
};
