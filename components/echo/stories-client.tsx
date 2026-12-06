"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { ArrowRight, BookOpen, ChevronDown, Search, SlidersHorizontal, Plus } from "lucide-react"
import { AppShell } from "./app-shell"
import { useEcho } from "./store"
import { categories, formatDate } from "./data"

export function StoriesClient() {
  const { stories, createConversation } = useEcho()
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("全部主题")
  const [sort, setSort] = useState<"new" | "old">("new")
  const filtered = useMemo(() => stories.filter((story) => (category === "全部主题" || story.category === category) && `${story.title} ${story.summary} ${story.content}`.toLowerCase().includes(search.toLowerCase())).sort((a, b) => sort === "new" ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt)), [stories, category, search, sort])

  return <AppShell title="人生故事集" eyebrow="每一段记忆，都有自己的位置" description="这些故事不需要按时间排列。它们属于您，也只在您确认后进入故事书。">
    <div className="stories-toolbar"><label className="search-box"><Search /><span className="sr-only">搜索故事</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索一个人、一段记忆……" /></label><label className="filter-select"><SlidersHorizontal /><span className="sr-only">按主题筛选</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option>全部主题</option>{categories.map((item) => <option key={item}>{item}</option>)}</select><ChevronDown /></label><button className="button button-primary button-small" type="button" onClick={async () => { const id = await createConversation(); window.location.href = `/conversation/${id}` }}><Plus /> 新建故事</button></div>
    <div className="stories-results"><span>共 {filtered.length} 段故事</span><button type="button" onClick={() => setSort((value) => value === "new" ? "old" : "new")}>按{sort === "new" ? "最近" : "最早"}创建 <ChevronDown /></button></div>
    {filtered.length ? <div className="story-grid">{filtered.map((story, index) => <article className="story-card" key={story.id}><Link href={`/stories/${story.id}`} className="story-card-cover"><div className={`story-cover-art cover-${index % 4}`}><span>{String(index + 1).padStart(2, "0")}</span><strong>{story.category}</strong><i>{story.title.slice(0, 1)}</i></div><span className={`story-status ${story.status === "confirmed" ? "status-confirmed" : ""}`}>{story.status === "confirmed" ? "已确认" : story.status === "archived" ? "已归档" : "待本人确认"}</span></Link><div className="story-card-content"><span className="story-category">{story.category}</span><h2><Link href={`/stories/${story.id}`}>{story.title}</Link></h2><p>{story.summary}</p><div className="story-card-meta"><span>{formatDate(story.createdAt)}</span><Link href={`/stories/${story.id}`} aria-label={`打开${story.title}`}><ArrowRight /></Link></div></div></article>)}</div> : <div className="empty-panel stories-empty"><BookOpen /><h3>{search || category !== "全部主题" ? "没有找到这段记忆" : "您的故事集还空着"}</h3><p>{search || category !== "全部主题" ? "试试换一个关键词或主题。" : "从一段轻松的讲述开始，整理好的故事会先交给您确认。"}</p>{!search && category === "全部主题" && <button className="button button-primary button-small" type="button" onClick={async () => { const id = await createConversation(); window.location.href = `/conversation/${id}` }}><Plus /> 开始讲述</button>}</div>}
    <div className="stories-privacy"><span>⌑</span><p>尚未确认的故事不会收入人生故事书，也不会自动分享给家人。</p><Link href="/book">查看我的故事书 <ArrowRight /></Link></div>
  </AppShell>
}
