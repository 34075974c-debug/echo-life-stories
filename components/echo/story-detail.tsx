"use client"

import Link from "next/link"
import { useEffect, useMemo, useState, type ChangeEvent } from "react"
import { QRCodeSVG } from "qrcode.react"
import { ArrowLeft, ArrowRight, AudioLines, BookOpen, Check, Copy, Download, Feather, ImagePlus, LockKeyhole, Mic2, ShieldCheck, Share2, Trash2, Volume2 } from "lucide-react"
import { AppShell } from "./app-shell"
import { useEcho } from "./store"
import { formatDate } from "./data"
import { createClient } from "@/lib/supabase/client"

export function StoryDetail({ id }: { id: string }) {
  const { stories, demo, userId, updatePermission, revokeShare } = useEcho()
  const story = useMemo(() => stories.find((item) => item.id === id), [stories, id])
  const [permission, setPermission] = useState<"private" | "family" | "link">(story?.permission ?? "private")
  const [shareUrl, setShareUrl] = useState<string | null>(story?.shareUrl ?? null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(story?.photoUrl ?? null)
  const [audioUrl, setAudioUrl] = useState<string | null>(story?.audioUrl ?? null)
  const [mediaName, setMediaName] = useState("")
  const [notice, setNotice] = useState("")
  const [error, setError] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!story) return
    setPermission(story.permission ?? "private")
    setShareUrl(story.shareUrl ?? null)
  }, [story?.id, story?.permission, story?.shareUrl])

  useEffect(() => {
    if (!story || demo || !userId) return
    let active = true
    async function loadMedia() {
      const supabase = createClient()
      const { data } = await supabase.from("media_assets").select("id,type,file_url,file_name").eq("story_id", id).eq("user_id", userId!)
      if (!active || !data) return
      for (const asset of data) {
        const { data: signed } = await supabase.storage.from("echo-private").createSignedUrl(asset.file_url, 600)
        if (!active || !signed?.signedUrl) continue
        if (asset.type === "photo") { setPhotoUrl(signed.signedUrl); setMediaName(asset.file_name) }
        if (asset.type === "audio") setAudioUrl(signed.signedUrl)
      }
    }
    void loadMedia()
    return () => { active = false }
  }, [story, demo, userId, id])

  async function savePermission(next: "private" | "family" | "link") {
    if (!story) return
    setSaving(true); setError(""); setNotice("")
    try {
      const result = await updatePermission(story.id, next)
      setPermission(next); setShareUrl(result)
      setNotice(next === "private" ? "分享授权已撤回，故事已恢复为仅本人可见。" : next === "family" ? "已授权给家属关系中的成员。" : "已生成可撤销的故事分享链接。")
    } catch (cause) { setError(cause instanceof Error ? cause.message : "授权操作失败，请稍后重试。") }
    finally { setSaving(false) }
  }

  async function upload(event: ChangeEvent<HTMLInputElement>, type: "photo" | "audio") {
    const file = event.target.files?.[0]
    if (!file || !story) return
    setError(""); setNotice("")
    if (file.size > 50 * 1024 * 1024) { setError("文件最大支持 50 MB。"); return }
    if (demo || !userId) {
      const url = URL.createObjectURL(file)
      if (type === "photo") setPhotoUrl(url); else setAudioUrl(url)
      setMediaName(file.name); setNotice("文件已在本次演示中载入，演示文件不会上传到云端。")
      return
    }
    setSaving(true)
    try {
      const supabase = createClient()
      const safeName = file.name.replace(/[^\p{L}\p{N}._-]/gu, "-")
      const path = `${userId}/${story.id}/${type}/${crypto.randomUUID()}-${safeName}`
      const { error: uploadError } = await supabase.storage.from("echo-private").upload(path, file, { contentType: file.type, upsert: false })
      if (uploadError) throw uploadError
      const { error: rowError } = await supabase.from("media_assets").insert({ user_id: userId, story_id: story.id, type, file_url: path, file_name: file.name })
      if (rowError) throw rowError
      const { data: signed } = await supabase.storage.from("echo-private").createSignedUrl(path, 600)
      if (type === "photo") setPhotoUrl(signed?.signedUrl ?? null); else setAudioUrl(signed?.signedUrl ?? null)
      setMediaName(file.name); setNotice("文件已上传至私有空间。访问链接将在短时后失效，需要时可重新打开故事。")
    } catch { setError("上传失败。请确认登录状态、文件格式与私有存储配置。") }
    finally { setSaving(false); event.target.value = "" }
  }

  async function copyLink() {
    if (!shareUrl) return
    try { await navigator.clipboard.writeText(shareUrl); setNotice("分享链接已复制。") } catch { setNotice("无法访问剪贴板，请复制二维码下方的链接。") }
  }

  if (!story) return <AppShell title="故事详情"><div className="empty-panel"><BookOpenIcon /><h3>找不到这篇故事</h3><p>可能是故事未在此浏览器会话中保存。</p><Link className="button button-primary button-small" href="/stories">回到人生故事集 <ArrowRight /></Link></div></AppShell>

  return <AppShell title="故事详情" eyebrow="一段值得珍藏的记忆">
    <div className="detail-topline"><Link href="/stories"><ArrowLeft /> 回到故事集</Link><span className={`pill ${story.status === "confirmed" ? "pill-sage" : "pill-draft"}`}>{story.status === "confirmed" ? "已由本人确认" : "待本人确认"}</span></div>
    <article className="story-detail-grid"><div className="story-detail-main"><div className="detail-cover"><div className="detail-cover-frame"><span className="detail-cover-number">ECH0 · MEMOIR</span><strong>{story.category}</strong><span className="detail-cover-character">{story.title.slice(0, 1)}</span><small>人生回响 · 故事篇章</small></div></div><div className="story-detail-copy"><div className="story-detail-meta"><span>{story.category}</span><span>·</span><span>{formatDate(story.createdAt)}</span>{story.occurredAt && <><span>·</span><span>{story.occurredAt}</span></>}</div><h1>{story.title}</h1><p className="story-summary">{story.summary}</p><div className="story-body">{story.content.split("\n").filter(Boolean).map((paragraph, index) => <p key={`${index}-${paragraph.slice(0, 8)}`}>{paragraph}</p>)}</div><div className="detail-author-note"><Feather /><span>故事经过文字整理，保留了讲述中的信息；请以您自己的记忆为准。</span></div>
      <section className="detail-media-section"><div className="section-title-row"><div><div className="eyebrow-line"><ImagePlus /> 这段记忆的声音与照片</div><p>仅本人可见；分享媒体需单独确认授权。</p></div></div><div className="media-grid">{photoUrl ? <figure className="media-preview"><img src={photoUrl} alt={`${story.title}的关联照片`} /><figcaption>{mediaName || "关联照片"}</figcaption></figure> : <label className="media-add-card"><ImagePlus /><span>添加一张照片</span><small>JPG、PNG、WebP</small><input aria-label="上传故事照片" type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void upload(event, "photo")} /></label>}{audioUrl ? <div className="audio-card"><AudioLines /><strong>原声讲述</strong><audio controls src={audioUrl}>您的浏览器不支持音频播放。</audio><label className="replace-audio">更换音频<input aria-label="更换故事音频" type="file" accept="audio/*" onChange={(event) => void upload(event, "audio")} /></label></div> : <label className="media-add-card"><Mic2 /><span>关联一段原声音频</span><small>MP3、M4A、WAV、WebM</small><input aria-label="上传故事音频" type="file" accept="audio/*" onChange={(event) => void upload(event, "audio")} /></label>}</div></section>
    </div></div><aside className="story-detail-side"><div className="panel panel-pad detail-actions"><div className="eyebrow-line"><ShieldCheck /> 故事与隐私</div><h2>由您决定，谁能听见。</h2><p>默认仅本人可见。您可以授权给已关联家属，或生成可撤销的分享链接。</p><Link className="button button-quiet button-small detail-edit" href={`/stories/${story.id}/edit`}>编辑故事 <ArrowRight /></Link><div className="privacy-divider" /><label className="form-field"><span>分享范围</span><select className="field-control" value={permission} onChange={(event) => void savePermission(event.target.value as "private" | "family" | "link")} disabled={saving || story.status !== "confirmed"}><option value="private">仅本人可见</option><option value="family">已关联的家属可见</option><option value="link">通过二维码链接访问</option></select></label>{story.status !== "confirmed" && <p className="privacy-hint">请先确认故事，才能设置分享范围。</p>}{error && <p className="form-feedback form-error" role="alert">{error}</p>}{notice && <p className="form-feedback form-success" role="status"><Check />{notice}</p>}{permission !== "private" && <button type="button" className="button button-quiet button-small revoke-button" onClick={() => void savePermission("private")} disabled={saving}><Trash2 /> 撤回授权</button>}</div>
      {permission === "link" && shareUrl && <div className="panel panel-pad qr-panel"><div className="eyebrow-line"><Share2 /> 故事分享二维码</div><h3>扫码阅读这篇故事</h3><div className="qr-frame"><QRCodeSVG value={shareUrl} size={164} bgColor="#fffdf8" fgColor="#5a4636" level="M" /></div><p>二维码指向故事分享页，不会暴露音频文件地址。持有链接的人都可以访问，请谨慎转发。</p><button type="button" className="button button-light button-small" onClick={() => void copyLink()}><Copy /> 复制分享链接</button><a className="qr-link" href={shareUrl} target="_blank" rel="noreferrer">打开分享页面 <ArrowRight /></a></div>}
      {permission === "family" && <div className="panel panel-pad family-grant"><UsersIcon /><h3>家属授权</h3><p>只有已接受家庭关系邀请的账号可以看到这篇已确认的故事。未授权的故事与音频不会显示。</p><Link href="/family">查看家属端 <ArrowRight /></Link></div>}
      {demo && <div className="demo-inline">演示模式：故事与授权仅保存在当前浏览器会话中，不会生成真实可公开访问的链接。</div>}
      <div className="alert-note privacy-alert"><LockKeyhole /><span>撤回分享后，新的访问将被阻止。已经下载或保存的副本无法远程删除。</span></div>
    </aside></article>
  </AppShell>
}

function BookOpenIcon() { return <BookOpen /> }
function UsersIcon() { return <Share2 /> }
