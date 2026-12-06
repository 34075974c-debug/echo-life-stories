"use client"

import Link from "next/link"
import { useMemo, useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft, ArrowRight, Check, CircleHelp, Feather, RefreshCw, ShieldCheck } from "lucide-react"
import { AppShell } from "./app-shell"
import { useEcho } from "./store"
import { categories } from "./data"

export function StoryEditor({ id }: { id: string }) {
  const router = useRouter()
  const { stories, updateStory, confirmStory, demo } = useEcho()
  const story = useMemo(() => stories.find((item) => item.id === id), [stories, id])
  const [title, setTitle] = useState(story?.title ?? "")
  const [content, setContent] = useState(story?.content ?? "")
  const [category, setCategory] = useState(story?.category ?? "其他")
  const [rewriteRequest, setRewriteRequest] = useState("")
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")

  async function save(event?: FormEvent) {
    event?.preventDefault()
    if (!story) return
    setSaving(true); setError(""); setNotice("")
    try { await updateStory(story.id, { title: title.trim() || "一段想起的往事", content, category }); setNotice("已保存修改。您可以继续编辑，或确认这篇故事。") }
    catch { setError("保存失败，请检查网络连接后重试。") }
    finally { setSaving(false) }
  }

  async function rewrite() {
    if (!rewriteRequest.trim() || !story) return
    setSaving(true); setError(""); setNotice("")
    try {
      const response = await fetch("/api/ai/rewrite-story", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, content, request: rewriteRequest }) })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error)
      setTitle(payload.title); setContent(payload.content); setNotice(payload.demo ? "演示模式未启用真实 AI，原文未改动。您可以直接在正文中编辑。" : "已重新整理，请核对故事中的每一处事实。")
    } catch (cause) { setError(cause instanceof Error ? cause.message : "重新整理失败。") }
    finally { setSaving(false) }
  }

  async function confirm() {
    if (!story) return
    setSaving(true); setError("")
    try { await updateStory(story.id, { title: title.trim() || "一段想起的往事", content, category }); await confirmStory(story.id); router.push(`/stories/${story.id}`) }
    catch { setError("确认保存失败，请稍后重试。") }
    finally { setSaving(false) }
  }

  if (!story) return <AppShell title="整理故事"><div className="empty-panel"><Feather /><h3>找不到这篇故事</h3><p>演示内容仅在当前会话有效，或这篇故事已被删除。</p><Link className="button button-primary button-small" href="/stories">回到故事集 <ArrowRight /></Link></div></AppShell>

  return <AppShell title="整理一段故事" eyebrow="您的故事，由您确认" description={demo ? "这是一份供您修改的演示草稿。确认后仅保留在当前浏览器会话，不会写入数据库。" : "这是一份供您修改的草稿。只有您确认后，它才会进入正式故事集与故事书。"}>
    <div className="editor-back-row"><Link href={`/stories/${story.id}`}><ArrowLeft /> 返回故事</Link><span className="pill pill-draft">待本人确认</span></div>
    <div className="editor-layout">
      <form className="editor-form panel" onSubmit={(event) => void save(event)}>
        <div className="editor-form-head"><div><span className="editor-overline">MY STORY · DRAFT</span><h2>这篇故事，您来作主。</h2></div><Feather /></div>
        <div className="form-field"><label htmlFor="story-title">故事标题</label><input className="field-control" id="story-title" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} placeholder="给这段回忆取个名字" /></div>
        <div className="form-field"><label htmlFor="story-category">故事主题 <span className="muted">（可选）</span></label><select className="field-control" id="story-category" value={category} onChange={(event) => setCategory(event.target.value)}>{categories.map((item) => <option key={item}>{item}</option>)}</select></div>
        <div className="form-field"><label htmlFor="story-content">故事正文</label><textarea className="field-control field-area" id="story-content" value={content} onChange={(event) => setContent(event.target.value)} rows={11} placeholder="这里呈现对话中的原有讲述。您可以修改、补充或删去任何内容。" /></div>
        <div className="editor-count">{content.length} 字 <span>· 可随时回来修改</span></div>
        {error && <p className="form-feedback form-error" role="alert">{error}</p>}{notice && <p className="form-feedback form-success" role="status"><Check />{notice}</p>}
        <div className="button-row editor-actions"><button className="button button-quiet" type="submit" disabled={saving}>保存修改</button><button className="button button-primary" type="button" onClick={() => void confirm()} disabled={saving || !content.trim()}><Check /> 确认并保存</button></div>
      </form>
      <aside className="editor-side">
        <div className="panel panel-pad rewrite-panel"><div className="eyebrow-line"><RefreshCw /> 重新整理</div><h3>告诉我想怎么调整</h3><p>例如“把语气改得更像我平时说话”，不确定的事实不会自行补充。</p><textarea className="field-control" aria-label="重新整理要求" value={rewriteRequest} onChange={(event) => setRewriteRequest(event.target.value)} placeholder="请描述您希望的调整……" rows={3} /><button className="button button-light button-small" type="button" onClick={() => void rewrite()} disabled={saving || !rewriteRequest.trim()}><RefreshCw /> 重新整理文字</button></div>
        <div className="alert-note editor-safety"><ShieldCheck /><span>所有故事在确认前都只是草稿。AI 可能整理不准确，请按您的记忆逐句核对。</span></div>
        <div className="editor-quote"><CircleHelp /><p>如果有内容不想保留，直接删去即可。您的选择不会被追问。</p></div>
        {demo && <div className="demo-inline">演示模式：这篇故事在当前浏览器会话中保存。</div>}
      </aside>
    </div>
  </AppShell>
}
