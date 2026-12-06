"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, BookOpen, Camera, Clock3, Headphones, LockKeyhole, Mic2 } from "lucide-react"
import { AppShell } from "@/components/echo/app-shell"
import { useEcho } from "@/components/echo/store"

export default function ElderHomePage() {
  const router = useRouter()
  const { conversations, displayName, createConversation, error } = useEcho()
  const lastConversation = conversations.find((conversation) => conversation.status !== "completed")

  async function begin() {
    try {
      const id = await createConversation()
      router.push(`/conversation/${id}`)
    } catch {
      // The visible alert preserves a clear next step if saving fails.
    }
  }

  return <AppShell>
    <div className="elder-home">
      <header className="elder-home-heading">
        <span className="elder-home-brand">人生回响 <i>Echo</i></span>
        <h1>今天，想起了什么？</h1>
        <p>{displayName}，不用准备，也不用着急。想到什么，就从哪里开始。</p>
      </header>

      <section className="elder-start-card" aria-labelledby="start-story-title">
        <button className="elder-start-button" type="button" onClick={() => void begin()}>
          <span className="elder-start-icon"><Mic2 aria-hidden="true" /></span>
          <span className="elder-start-label" id="start-story-title">开始讲述</span>
          <span className="elder-start-hint">轻轻一点，就可以和我聊聊。</span>
          <ArrowRight className="elder-start-arrow" aria-hidden="true" />
        </button>
      </section>

      {error && <div className="alert-note home-error" role="alert"><LockKeyhole />{error}</div>}

      {lastConversation && <Link className="elder-continue-card" href={`/conversation/${lastConversation.id}`}>
        <span className="elder-continue-icon"><Clock3 aria-hidden="true" /></span>
        <span><strong>继续上次的故事</strong><small>从上次停下的地方接着说</small></span>
        <ArrowRight aria-hidden="true" />
      </Link>}

      <section className="elder-home-links" aria-label="更多回忆入口">
        <Link href="/stories" className="elder-home-link"><span className="elder-home-link-icon"><BookOpen aria-hidden="true" /></span><span><strong>我的人生故事</strong><small>慢慢翻阅亲口讲述的回忆</small></span><ArrowRight aria-hidden="true" /></Link>
        <Link href="/profile#media" className="elder-home-link"><span className="elder-home-link-icon elder-home-link-sage"><Camera aria-hidden="true" /></span><span><strong>我的照片与声音</strong><small>查看故事里的照片和原声</small></span><ArrowRight aria-hidden="true" /></Link>
        <Link href="/profile#voice" className="elder-home-link"><span className="elder-home-link-icon elder-home-link-sand"><Headphones aria-hidden="true" /></span><span><strong>听听陪伴者的声音</strong><small>按您的习惯调整声音</small></span><ArrowRight aria-hidden="true" /></Link>
      </section>

      <p className="elder-home-privacy"><LockKeyhole aria-hidden="true" /> 故事默认仅本人可见，分享由您决定。</p>
    </div>
  </AppShell>
}
