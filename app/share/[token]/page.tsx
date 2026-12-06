import { notFound } from "next/navigation"
import Link from "next/link"
import { AudioLines, BookOpen, LockKeyhole } from "lucide-react"
import { resolveSharedStory } from "@/lib/supabase/share-admin"

export const dynamic = "force-dynamic"

export default async function SharedStoryPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (token.startsWith("demo-")) return <main className="shared-story-page"><header className="shared-story-brand"><span><BookOpen aria-hidden="true" /></span> 人生回响 <i>Echo</i></header><section className="shared-story-card"><span className="pill">演示链接</span><h1>这是一个演示分享入口</h1><p className="shared-story-summary">演示故事只保存在当前浏览器会话中，不会被公开或写入云端。真实分享请先登录，并为本人确认的故事设置二维码授权。</p><Link className="button button-primary" href="/login">返回体验 <BookOpen aria-hidden="true" /></Link></section><footer>让记忆被听见，让人生被看见。</footer></main>
  const story = await resolveSharedStory(token)
  if (!story) notFound()

  return <main className="shared-story-page">
    <header className="shared-story-brand"><span><BookOpen aria-hidden="true" /></span> 人生回响 <i>Echo</i></header>
    <article className="shared-story-card">
      <div className="shared-story-label"><span>{story.category}</span><span>由讲述者授权分享</span></div>
      <h1>{story.title}</h1>
      <p className="shared-story-summary">{story.summary}</p>
      <p className="shared-story-byline">{story.author}{story.occurredAt ? ` · ${story.occurredAt}` : ""}</p>
      {story.photoUrl && <img className="shared-story-photo" src={story.photoUrl} alt={`${story.title}的关联照片`} />}
      <div className="shared-story-content">{story.content.split("\n").filter(Boolean).map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 12)}`}>{paragraph}</p>)}</div>
      {story.audioUrl && <section className="shared-story-audio"><div><AudioLines aria-hidden="true" /><div><strong>原声讲述</strong><span>听听讲述者亲口说起这段回忆</span></div></div><audio controls preload="none" src={story.audioUrl}>您的浏览器不支持音频播放。</audio></section>}
      <p className="shared-story-privacy"><LockKeyhole aria-hidden="true" /> 分享授权可由讲述者随时撤回。请尊重这份托付。</p>
    </article>
    <footer>让记忆被听见，让人生被看见。</footer>
  </main>
}
