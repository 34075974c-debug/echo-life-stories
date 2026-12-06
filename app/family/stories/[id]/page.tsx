import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { ArrowLeft, BookOpen, LockKeyhole } from "lucide-react"
import { AppShell } from "@/components/echo/app-shell"
import { createClient } from "@/lib/supabase/server"

export default async function FamilyStoryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: story, error } = await supabase.from("stories")
    .select("id,title,summary,content,category,occurred_at,confirmed_at,status")
    .eq("id", id)
    .eq("status", "confirmed")
    .maybeSingle()
  if (error || !story) notFound()

  return <AppShell title="家人的故事" eyebrow="由讲述者确认并授权">
    <div className="family-detail-back"><Link href="/family"><ArrowLeft aria-hidden="true" /> 返回家庭记忆</Link></div>
    <article className="family-detail-card panel">
      <span className="pill pill-sage">{story.category ?? "人生故事"} · 已授权</span>
      <h1>{story.title}</h1>
      {story.occurred_at && <p className="family-detail-time">{story.occurred_at}</p>}
      {story.summary && <p className="family-detail-summary">{story.summary}</p>}
      <div className="family-detail-content">{String(story.content ?? "").split("\n").filter(Boolean).map((paragraph: string, index: number) => <p key={`${index}-${paragraph.slice(0, 12)}`}>{paragraph}</p>)}</div>
      <div className="family-detail-privacy"><LockKeyhole aria-hidden="true" /> 仅显示本人确认并授权的故事。音频与照片未获单独授权时不会展示。</div>
      <Link href="/family" className="button button-quiet"><BookOpen aria-hidden="true" /> 返回已授权故事</Link>
    </article>
  </AppShell>
}
