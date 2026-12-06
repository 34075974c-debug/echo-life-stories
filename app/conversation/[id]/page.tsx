import { ConversationClient } from "@/components/echo/conversation-client"

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <ConversationClient id={id} />
}
