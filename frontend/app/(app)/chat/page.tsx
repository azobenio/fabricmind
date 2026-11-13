import { Suspense } from "react";
import type { Metadata } from "next";
import { ChatView } from "@/components/chat/ChatView";

export const metadata: Metadata = { title: "Chat" };

export default function ChatPage() {
  // ChatView reads the conversation from the URL (?s=), which needs a Suspense boundary
  // on a prerendered page.
  return (
    <Suspense fallback={null}>
      <ChatView />
    </Suspense>
  );
}
