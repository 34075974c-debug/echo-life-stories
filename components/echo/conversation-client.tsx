"use client"

import Link from "next/link"
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react"
import { readChatStream } from "@/lib/chat-stream"
import { useRouter } from "next/navigation"
import { ArrowLeft, ArrowRight, BookOpen, Check, Clock3, LockKeyhole, Mic2, Pause, Play, Send, Square, Volume2 } from "lucide-react"
import { AppShell } from "./app-shell"
import { useEcho } from "./store"
import type { Message } from "./data"

export function ConversationClient({ id }: { id: string }) {
  const router = useRouter()
  const { conversations, appendMessage, finishConversation, createStory, demo, ready, userId } = useEcho()
  const conversation = conversations.find((item) => item.id === id)
  const [input, setInput] = useState("")
  const [busy, setBusy] = useState(false)
  const [streamingReply, setStreamingReply] = useState("")
  const [recording, setRecording] = useState(false)
  const [paused, setPaused] = useState(false)
  const [transcribing, setTranscribing] = useState(false)
  const [recordingNotice, setRecordingNotice] = useState("")
  const [error, setError] = useState("")
  const recorder = useRef<MediaRecorder | null>(null)
  const chunks = useRef<Blob[]>([])
  const stream = useRef<MediaStream | null>(null)
  const transcript = conversation?.messages ?? []
  const scrollRef = useRef<HTMLDivElement>(null)
  const activeRequest = useRef<AbortController | null>(null)

  useEffect(() => () => activeRequest.current?.abort(), [id])

  async function sendMessage(event?: FormEvent) {
    event?.preventDefault()
    const text = input.trim()
    if (!text || busy || !conversation) return
    const now = new Date().toISOString()
    const userMessage: Message = { id: crypto.randomUUID(), role: "user", content: text, createdAt: now }
    const messages = [...transcript.map(({ role, content }) => ({ role, content })), { role: "user" as const, content: text }]
    setError(""); setInput(""); setBusy(true); setStreamingReply("")
    const controller = new AbortController()
    activeRequest.current = controller
    try {
      await appendMessage(id, userMessage)
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/event-stream" },
        signal: controller.signal,
        body: JSON.stringify({ messages }),
      })
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}))
        const status = typeof payload.status === "number" ? payload.status : response.status
        throw new Error(`${payload.error || "火山方舟暂时没有回复成功。"}（HTTP ${status}）`)
      }
      const reply = await readChatStream(response, setStreamingReply)
      await appendMessage(id, { id: crypto.randomUUID(), role: "assistant", content: reply, createdAt: new Date().toISOString() })
      setStreamingReply("")
      requestAnimationFrame(() => scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }))
    } catch (cause) {
      if (controller.signal.aborted) return
      setInput(text)
      setStreamingReply("")
      setError(cause instanceof Error ? cause.message : "回复失败，请检查连接后再试。")
    } finally {
      if (activeRequest.current === controller) activeRequest.current = null
      setBusy(false)
    }
  }

  async function startRecording() {
    setRecordingNotice(""); setError("")
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") { setRecordingNotice("此浏览器暂不支持录音。您可以直接使用下方文字输入。") ; return }
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ audio: true })
      const instance = new MediaRecorder(stream.current)
      recorder.current = instance
      chunks.current = []
      instance.ondataavailable = (event) => { if (event.data.size) chunks.current.push(event.data) }
      instance.onstop = async () => {
        setRecording(false); setPaused(false); setTranscribing(true)
        const blob = new Blob(chunks.current, { type: instance.mimeType || "audio/webm" })
        const file = new File([blob], `echo-${Date.now()}.webm`, { type: blob.type })
        const formData = new FormData(); formData.set("audio", file)
        try {
          const response = await fetch("/api/ai/transcribe", { method: "POST", body: formData })
          const result = await response.json()
          if (!response.ok) setRecordingNotice(result.error || "录音已完成；当前未配置语音转文字服务。您可以手动输入刚才的讲述。")
          else setInput((current) => current ? `${current} ${result.text}` : result.text)
        } catch { setRecordingNotice("录音已完成，但暂时无法连接语音转文字服务。您可以手动输入讲述内容。") }
        finally { setTranscribing(false); stream.current?.getTracks().forEach((track) => track.stop()); stream.current = null }
      }
      instance.start(); setRecording(true)
    } catch { setRecordingNotice("无法访问麦克风。请检查浏览器权限，或改用文字输入。") }
  }

  function readReply(text: string) {
    if (!("speechSynthesis" in window)) { setRecordingNotice("此浏览器暂不支持语音朗读。您可以继续阅读文字回复。"); return }
    window.speechSynthesis.cancel()
    const speech = new SpeechSynthesisUtterance(text)
    speech.lang = "zh-CN"
    speech.rate = 0.9
    window.speechSynthesis.speak(speech)
  }

  function stopRecording() { if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop() }
  function togglePause() {
    if (!recorder.current) return
    if (recorder.current.state === "recording") { recorder.current.pause(); setPaused(true) }
    else if (recorder.current.state === "paused") { recorder.current.resume(); setPaused(false) }
  }
  function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      if (event.nativeEvent.isComposing || event.keyCode === 229) return
      event.preventDefault(); void sendMessage()
    }
  }

  async function endAndArrange() {
    if (busy) return
    setBusy(true); setError("")
    try {
      if (recording) stopRecording()
      await finishConversation(id)
      const storyId = await createStory(id)
      router.push(`/stories/${storyId}/edit`)
    } catch (cause) { setError(cause instanceof Error ? cause.message : "暂时无法整理，请稍后再试。") }
    finally { setBusy(false) }
  }

  if (!ready) return <AppShell title="一段人生回忆"><div className="empty-panel"><Mic2 /><h3>正在读取您的聊天记录</h3><p>请稍等片刻。</p></div></AppShell>
  if (!conversation) return <AppShell title="一段人生回忆"><div className="empty-panel"><Mic2 /><h3>还没有这段对话</h3><p>可能是当前演示会话已结束，您可以回到首页重新开始。</p><Link className="button button-primary button-small" href="/elder">回到我的首页 <ArrowRight /></Link></div></AppShell>

  return <AppShell title="一段人生回忆" eyebrow="慢慢讲，不着急" description="您可以随时停下来、换个话题，或结束今天的讲述。">
    <div className="conversation-toolbar"><Link href="/elder" className="conversation-back"><ArrowLeft /> 返回首页</Link><div className="save-state"><span className="save-dot" /><Check /><span className="save-state-copy"><span className="save-state-full">{demo || !userId ? "仅本次体验保留" : "聊天记录保存到 Supabase"}</span><span className="save-state-compact">{demo || !userId ? "本次体验" : "已保存"}</span></span></div><span className="conversation-time"><Clock3 /><span className="conversation-time-full">{new Date(conversation.startedAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })} 开始</span><span className="conversation-time-compact">{new Date(conversation.startedAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}</span></span></div>
    <section className="conversation-panel panel">
      <div className="conversation-intro"><span className="conversation-avatar"><BookOpen aria-hidden="true" /></span><div><strong>慢慢讲，不着急</strong><span>您可以从一个画面或名字开始；想停下或换话题也没关系。</span></div></div>
      {(demo || !userId) && <div className="conversation-auth-note" role="note"><LockKeyhole /><span className="conversation-auth-note-full">本次演示会将讲述内容发送至 AI 服务生成回应；内容仅临时保存在当前浏览器会话，不写入数据库。</span><span className="conversation-auth-note-compact">讲述内容会发送至 AI 服务生成回应；仅临时保存在此浏览器，不写入数据库。</span></div>}
      <div className="message-list" ref={scrollRef} aria-live="polite">
        {transcript.map((message) => <article className={`message-row ${message.role === "user" ? "message-user" : "message-assistant"}`} key={message.id}><span className={`message-avatar ${message.role === "user" ? "message-avatar-user" : ""}`}>{message.role === "user" ? "我" : <BookOpen aria-hidden="true" />}</span><div className="message-content"><span className="message-author">{message.role === "user" ? "您的讲述" : "人生回响"}</span><div className="message-bubble">{message.content}</div><div className="message-meta"><time>{new Date(message.createdAt).toLocaleTimeString("zh-CN", { hour: "2-digit", minute: "2-digit" })}</time>{message.role === "assistant" && <button type="button" className="message-read-aloud" onClick={() => readReply(message.content)}><Volume2 aria-hidden="true" /> 朗读回复</button>}</div></div></article>)}
        {busy && streamingReply && <article className="message-row message-assistant" aria-live="polite"><span className="message-avatar"><BookOpen aria-hidden="true" /></span><div className="message-content"><span className="message-author">人生回响 · 正在回复</span><div className="message-bubble">{streamingReply}</div></div></article>}
        {busy && !streamingReply && <div className="typing-state" role="status"><span /><span /><span /> 正在整理回应…</div>}
      </div>
      {error && <div className="conversation-error" role="alert">{error}</div>}
      {recordingNotice && <div className="alert-note recording-note" role="status"><Mic2 />{recordingNotice}</div>}
      <form className="composer" onSubmit={(event) => void sendMessage(event)}>
        <div className="composer-topline"><span>{recording ? paused ? "录音已暂停" : "正在录音，请慢慢说" : transcribing ? "正在提交录音…" : "写下您想说的话"}</span><span>Enter 发送 · Shift + Enter 换行</span></div>
        <div className="composer-input-row"><textarea aria-label="输入您想讲述的内容" value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={onKeyDown} placeholder="例如：我小时候住的那条街……" rows={2} disabled={busy} /><div className="composer-actions">{recording ? <><button className={`record-pause ${paused ? "is-paused" : ""}`} type="button" onClick={togglePause} aria-label={paused ? "继续录音" : "暂停录音"}>{paused ? <Play /> : <Pause />}</button><button className="record-stop" type="button" onClick={stopRecording} aria-label="结束录音"><Square /></button></> : <button className="record-button" type="button" onClick={() => void startRecording()} disabled={transcribing || busy} aria-label="开始语音录音"><Mic2 /></button>}<button className="send-button" type="submit" disabled={!input.trim() || busy || recording} aria-label="发送讲述"><Send /></button></div></div>
        <div className="composer-foot"><span><LockKeyhole /> 对话仅您可见；整理故事需您确认。</span><button type="button" className="end-conversation" onClick={() => void endAndArrange()} disabled={busy || transcribing}>结束并整理故事 <ArrowRight /></button></div>
      </form>
    </section>
    <div className="conversation-bottom-note">想暂停一下？直接离开页面即可。下次可从“继续上次的故事”回来。</div>
  </AppShell>
}
