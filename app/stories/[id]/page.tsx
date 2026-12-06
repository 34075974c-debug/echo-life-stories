import { StoryDetail } from "@/components/echo/story-detail"

export default async function StoryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <StoryDetail id={id} />
}
