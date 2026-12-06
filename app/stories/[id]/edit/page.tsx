import { StoryEditor } from "@/components/echo/story-editor"

export default async function EditStoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <StoryEditor id={id} />
}
