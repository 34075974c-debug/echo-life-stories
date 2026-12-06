"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowDown, ArrowUp, BookOpen, Check, Download, ImagePlus, Printer, Sparkles, Volume2 } from "lucide-react"
import { AppShell } from "./app-shell"
import { useEcho } from "./store"
import type { Story } from "./data"
import "./book.css"

export function BookClient() {
  const { stories, displayName, ready, demo } = useEcho()
  const confirmed = useMemo(() => stories.filter((story) => story.status === "confirmed"), [stories])
  const confirmedById = useMemo(() => new Map(confirmed.map((story) => [story.id, story])), [confirmed])
  const [selected, setSelected] = useState<string[]>([])
  const initialized = useRef(false)
  const [bookTitle, setBookTitle] = useState("人生回响")
  const [subtitle, setSubtitle] = useState("我的人生故事")
  const [foreword, setForeword] = useState("每一段经历，都值得被认真珍藏。")
  const [notice, setNotice] = useState("")
  const [coverUrl, setCoverUrl] = useState<string | null>(null)
  const orderedStories = selected.flatMap((id) => {
    const story = confirmedById.get(id)
    return story ? [story] : []
  })

  useEffect(() => {
    if (!ready || initialized.current) return
    initialized.current = true
    setSelected(confirmed.map((story) => story.id))
  }, [ready, confirmed])

  function toggle(id: string) { setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]) }
  function move(index: number, direction: -1 | 1) {
    const next = [...selected]
    const target = index + direction
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    setSelected(next)
  }
  async function prepareBook() {
    if (!orderedStories.length) return
    if (!demo) {
      try {
        const response = await fetch("/api/book/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ storyIds: selected, title: bookTitle, subtitle, foreword }) })
        const result = await response.json()
        if (!response.ok) throw new Error(result.error || "暂时无法生成故事书预览。")
        setNotice("已从云端读取您选择的本人确认故事，预览已更新。")
        return
      } catch (cause) {
        setNotice(cause instanceof Error ? cause.message : "暂时无法生成故事书预览。")
        return
      }
    }
    setNotice("演示预览已按当前篇章顺序更新；这些演示内容不会写入云端。")
  }
  function printBook() {
    if (!orderedStories.length) return
    window.print()
  }
  function downloadText() {
    const content = [`# ${bookTitle}`, `## ${subtitle}`, `\n${displayName} · ${new Date().toLocaleDateString("zh-CN")}`, `\n${foreword}`, ...orderedStories.map((story, index) => `\n\n---\n\n## ${index + 1}. ${story.title}\n\n${story.content}`), "\n\n人生没有标准答案，每一段真实经历，都值得被听见。"].join("\n")
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "人生回响-我的人生故事.md"; anchor.click(); URL.revokeObjectURL(url)
  }

  return <AppShell title="我的人生故事书" eyebrow="把确认过的故事，装订成册" description="挑选已经确认的故事，写下前言，调整顺序。您随时可以回来修改。">
    <div className="book-builder"><div className="book-controls">
      <section className="panel panel-pad book-settings"><div className="eyebrow-line"><BookOpen /> 故事书设置</div><h2>一本由您编排的人生回忆录</h2><div className="form-field"><label htmlFor="book-title">书名</label><input id="book-title" className="field-control" value={bookTitle} onChange={(event) => setBookTitle(event.target.value)} maxLength={80} /></div><div className="form-field"><label htmlFor="book-subtitle">副标题</label><input id="book-subtitle" className="field-control" value={subtitle} onChange={(event) => setSubtitle(event.target.value)} maxLength={80} /></div><div className="form-field"><label htmlFor="book-foreword">扉页与前言</label><textarea id="book-foreword" className="field-control" rows={4} value={foreword} onChange={(event) => setForeword(event.target.value)} maxLength={1000} /></div><label className="cover-upload"><ImagePlus /><span>上传封面照片</span><small>本次预览使用，不公开上传</small><input type="file" accept="image/jpeg,image/png,image/webp" aria-label="选择故事书封面" onChange={(event) => { const file = event.target.files?.[0]; if (file) setCoverUrl(URL.createObjectURL(file)) }} /></label></section>
      <section className="panel panel-pad book-select"><div className="eyebrow-line"><Check /> 收录确认故事</div><div className="book-select-heading"><h2>选择篇章 <span>{selected.length}/{confirmed.length}</span></h2><span>草稿不会收入故事书</span></div>{confirmed.length ? <div className="book-chapter-list">{confirmed.map((story, index) => <div key={story.id} className={`book-chapter-option ${selected.includes(story.id) ? "selected" : ""}`}><label><input type="checkbox" checked={selected.includes(story.id)} onChange={() => toggle(story.id)} /><span className="chapter-checkbox"><Check /></span><span><strong>{story.title}</strong><small>{story.category} · 已确认</small></span></label>{selected.includes(story.id) && <span className="chapter-order"><button type="button" aria-label={`将${story.title}上移`} onClick={() => move(selected.indexOf(story.id), -1)} disabled={selected.indexOf(story.id) === 0}><ArrowUp /></button><button type="button" aria-label={`将${story.title}下移`} onClick={() => move(selected.indexOf(story.id), 1)} disabled={selected.indexOf(story.id) === selected.length - 1}><ArrowDown /></button></span>}</div>)}</div> : <div className="book-empty"><BookOpen /><p>确认后的故事会出现在这里。</p></div>}{notice && <div className="book-notice" role="status">{notice}</div>}<div className="book-action-row"><button className="button button-primary button-small" type="button" onClick={prepareBook} disabled={!orderedStories.length}><Sparkles /> 生成故事书预览</button><button className="button button-light button-small" type="button" onClick={printBook} disabled={!orderedStories.length}><Printer /> 打印 / 另存 PDF</button><button className="button button-light button-small" type="button" onClick={downloadText} disabled={!orderedStories.length}><Download /> 下载文字稿</button></div><p className="print-tip">选择“打印 / 另存 PDF”后，在浏览器打印窗口中选择“另存为 PDF”。</p></section>
    </div>
    <section className="book-preview-area" aria-label="故事书预览"><div className="book-preview-heading"><div className="eyebrow-line"><BookOpen /> 纸上故事 · 预览</div><span>建议使用浏览器打印功能导出 PDF</span></div><div className="memoir-book" id="memoir-book"><div className="memoir-cover" style={coverUrl ? { backgroundImage: `linear-gradient(#29211633,#29211655),url(${coverUrl})` } : undefined}><span className="memoir-small-title">A LIFE IN STORIES</span><div className="memoir-cover-title"><span>{bookTitle || "人生回响"}</span><i>{subtitle || "我的人生故事"}</i></div><div className="memoir-cover-rule" /><span className="memoir-author">{displayName}</span><span className="memoir-date">{new Date().toLocaleDateString("zh-CN", { year: "numeric", month: "long" })}</span></div><article className="memoir-foreword"><span className="memoir-page-label">前 言 · A NOTE</span><span className="memoir-quote-mark">“</span><p>{foreword || "每一段经历，都值得被认真珍藏。"}</p><span className="memoir-author-sign">{displayName}</span></article>{orderedStories.map((story, index) => <MemoirChapter key={story.id} story={story} index={index + 1} />)}<div className="memoir-last-page"><span>ENDPAPER · 回响</span><p>人生没有标准答案，<br />每一段真实经历，<br />都值得被听见。</p><span>人生回响 Echo</span></div></div></section></div>
  </AppShell>
}

function MemoirChapter({ story, index }: { story: Story; index: number }) {
  return <article className="memoir-chapter"><span className="memoir-page-label">CHAPTER {String(index).padStart(2, "0")} · {story.category}</span><span className="memoir-chapter-number">{String(index).padStart(2, "0")}</span><h3>{story.title}</h3>{story.occurredAt && <span className="memoir-time">{story.occurredAt}</span>}<div className="memoir-body">{story.content.split("\n").filter(Boolean).map((paragraph, line) => <p key={`${line}-${paragraph.slice(0, 8)}`}>{paragraph}</p>)}</div>{story.permission === "link" && story.shareUrl && <div className="memoir-audio-share"><Volume2 /><span>此篇故事已由本人授权分享二维码。请前往故事详情获取二维码。</span></div>}<span className="memoir-page-number">— {index + 1} —</span></article>
}
