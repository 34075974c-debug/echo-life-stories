"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { ArrowRight, BookOpen, Heart, LockKeyhole, UsersRound, Volume2 } from "lucide-react"
import { AppShell } from "./app-shell"
import { useEcho } from "./store"
import { formatDate, type Story } from "./data"
import { createClient } from "@/lib/supabase/client"

export function FamilyClient() {
  const { demo, stories } = useEcho()
  const [shared, setShared] = useState<Story[]>([])
  const [loading, setLoading] = useState(!demo)
  const [error, setError] = useState("")

  useEffect(() => {
    if (demo) {
      setShared(stories.filter((story) => story.status === "confirmed" && story.permission === "family"))
      setLoading(false)
      return
    }
    let active = true
    async function load() {
      try {
        const supabase = createClient()
        const { data, error: fetchError } = await supabase.from("stories").select("id,title,summary,content,category,occurred_at,status,created_at,confirmed_at,conversation_id").eq("status", "confirmed").order("confirmed_at", { ascending: false })
        if (fetchError) throw fetchError
        if (active) setShared((data ?? []).map((row) => ({ id: row.id, title: row.title, summary: row.summary ?? "", content: row.content, category: row.category ?? "其他", occurredAt: row.occurred_at, status: row.status, createdAt: row.created_at, confirmedAt: row.confirmed_at, conversationId: row.conversation_id, permission: "family" } as Story)))
      } catch { if (active) setError("暂时无法读取已授权内容。仅有效家庭关系中获准的故事可见。") }
      finally { if (active) setLoading(false) }
    }
    void load()
    return () => { active = false }
  }, [demo, stories])

  return <AppShell title="家庭记忆" eyebrow="只有被授权的故事，才会出现在这里" description="这些回忆来自家人的亲口讲述。没有授权的故事、对话和媒体不会被展示。">
    <section className="family-welcome"><div className="family-welcome-icon"><Heart /></div><div><span className="eyebrow-line">给家人的一封小信</span><h2>谢谢您，愿意听他们讲。</h2><p>每一段故事都是一份托付。请尊重讲述者对分享范围的选择。</p></div><div className="family-initial">林</div></section>
    <div className="family-summary"><span><BookOpen /> <strong>{shared.length}</strong> 篇已授权故事</span><span><LockKeyhole /> 未经授权的内容对家属不可见</span></div>
    {error && <div className="alert-note" role="alert"><LockKeyhole />{error}</div>}{loading ? <div className="empty-panel"><span className="loading-dot" /><p>正在读取授权内容…</p></div> : shared.length ? <div className="family-story-list">{shared.map((story) => <article className="family-story-card" key={story.id}><div className="family-story-emblem">{story.title.slice(0, 1)}</div><div className="family-story-info"><span className="pill pill-sage">已授权 · {story.category}</span><h2>{story.title}</h2><p>{story.summary}</p><div className="family-story-meta"><span>{formatDate(story.confirmedAt ?? story.createdAt)}</span><span><LockKeyhole /> 由讲述者授权</span></div></div><div className="family-story-actions"><Link className="button button-primary button-small" href={demo ? `/stories/${story.id}` : `/family/stories/${story.id}`}><BookOpen /> 阅读故事 <ArrowRight /></Link>{story.audioUrl && <span className="audio-available"><Volume2 /> 有原声</span>}</div></article>)}</div> : <div className="empty-panel family-empty"><UsersRound /><h3>暂时还没有收到分享</h3><p>当家人确认了故事并授权给已关联的家庭成员后，它就会出现在这里。您无法查看他们尚未分享的内容。</p><div className="family-invite-note">家庭邀请功能预留中。您可以先打开已分享给您的故事二维码。</div></div>}
    <div className="family-bottom-note"><LockKeyhole /><span>故事作者可以随时撤回授权。已下载或拍摄保存的副本无法由平台远程删除。</span></div>
  </AppShell>
}
