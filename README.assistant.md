## FuseGPT is an in-house AI assistant to help with all things Langfuse. Try it out [here](http://localhost:3000/assistant)

### Implementation and file structure

#### Database Migrations

- [Schema](./packages/shared/prisma/schema.prisma): Prisma schema with added migrations for Conversations and Messages tables
- [Generated migration.sql](./packages/shared/prisma/migrations/20260117162325_add_conversations_and_messages/migration.sql): Generated SQL code from Prisma migration

#### Server

- [Router](./web/src/server/api/routers/assistantRouter.ts): tRPC router to handle client requests
- [Service](./packages/shared/src/server/services/AssistantService/AssistantService.ts): AssistantService with the business logic to create, list, delete, and process user messages.

#### Client

- [Pages](./web/src/pages/assistant/): Client navigation pages structure for conversations routing
- [Feature Components](./web/src/features/assistant/components/): UI components that make up the entire Assistant solution

### Local execution

Follow instructions in [CONTRIBUTING.md](./CONTRIBUTING.md), under _Development Setup_ section to run project locally.

Click on the Assistant icon at the bottom of the left-hand sidebar, you can't miss it :). Or navigate to http://localhost:3000/assistant

Interact with just as you would any other chat-based AI.

### Testing

- [tRPC tests](./web/src/__tests__/async/assistant-trpc.servertest.ts)
- [Component tests](./web/src/__tests__/assistant.clienttest.tsx)

### Future improvements

- Implement pagination/infinite scrolling for both conversations and messages, to prevent overloading the UI
- Specialize the model for the Langfuse ecosystem
