import Page from "@/src/components/layouts/page";
import { ConversationMain } from "@/src/features/assistant/components/ConversationMain";

export default function Assistant() {
  return (
    <Page
      withPadding
      headerProps={{
        title: "FuseGPT",
        help: {
          description: "Help you, I shall",
        },
      }}
    >
      <ConversationMain />
    </Page>
  );
}
