"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Check, ChevronRight, Headphones, Image, LockKeyhole, LogOut, Mic2, ShieldCheck, Type, UsersRound, Volume2 } from "lucide-react"
import { AppShell } from "./app-shell"
import { useEcho } from "./store"

export function ProfileClient() {
  const router = useRouter()
  const { stories, displayName, role, demo, signOut } = useEcho()
  const [fontSize, setFontSize] = useState<"normal" | "large" | "largest">("normal")
  const [voiceNotice, setVoiceNotice] = useState("")

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem("echo-font-size")
      if (saved === "normal" || saved === "large" || saved === "largest") setFontSize(saved)
    } catch {
      setFontSize("normal")
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.echoFont = fontSize
    try { sessionStorage.setItem("echo-font-size", fontSize) } catch { /* The in-memory preference remains available. */ }
  }, [fontSize])

  function playVoiceSample() {
    if (!("speechSynthesis" in window)) {
      setVoiceNotice("此浏览器暂不支持语音朗读，您仍可以使用文字对话。")
      return
    }
    window.speechSynthesis.cancel()
    const speech = new SpeechSynthesisUtterance("您好，想起什么，我们就从哪里开始。不用着急，我会认真听您讲。")
    speech.lang = "zh-CN"
    speech.rate = 0.9
    speech.onend = () => setVoiceNotice("示例朗读已结束。")
    window.speechSynthesis.speak(speech)
    setVoiceNotice("正在播放语音示例；这是设备朗读，不是 AI 生成语音。")
  }

  async function leave() {
    await signOut()
    router.push("/")
  }

  return <AppShell title="个人中心" eyebrow="按您的习惯，慢慢调整">
    <div className="profile-page">
      <section className="profile-identity">
        <span className="profile-avatar">{displayName.slice(0, 1)}</span>
        <div><span className="profile-overline">我的空间</span><h2>{displayName}</h2><p>{demo ? "演示体验 · 内容仅保存在当前会话" : "已登录 · 故事仅本人可见"}</p></div>
        <span className="profile-role">{role === "elder" ? "讲述者" : role === "family" ? "家属" : "服务人员"}</span>
      </section>

      <section id="media" className="profile-section panel">
        <div className="profile-section-heading"><span className="profile-section-icon"><Image aria-hidden="true" /></span><div><h3>我的照片与声音</h3><p>每个故事中的媒体由您决定是否分享。</p></div></div>
        {stories.length ? <div className="profile-media-list">{stories.slice(0, 4).map((story) => <Link href={`/stories/${story.id}`} key={story.id}><span>{story.title}</span><small>{story.photoUrl || story.audioUrl ? "已有媒体" : "查看或添加媒体"}</small><ChevronRight aria-hidden="true" /></Link>)}</div> : <p className="profile-empty">整理后的故事会出现在这里，您可以为它添加照片或原声。</p>}
        <Link className="profile-section-link" href="/stories">前往人生故事 <ArrowRight aria-hidden="true" /></Link>
      </section>

      <section className="profile-section panel" aria-labelledby="font-setting-title">
        <div className="profile-section-heading"><span className="profile-section-icon profile-icon-sage"><Type aria-hidden="true" /></span><div><h3 id="font-setting-title">字体大小</h3><p>选择更适合您阅读的文字大小。</p></div></div>
        <div className="font-size-options" role="group" aria-label="选择字体大小">{([{ id: "normal", label: "标准" }, { id: "large", label: "大字" }, { id: "largest", label: "特大" }] as const).map((option) => <button type="button" key={option.id} aria-pressed={fontSize === option.id} onClick={() => setFontSize(option.id)}>{option.label}{fontSize === option.id && <Check aria-hidden="true" />}</button>)}</div>
        <p className="profile-footnote">字体偏好保存在本次浏览器会话中。</p>
      </section>

      <section id="voice" className="profile-section panel">
        <div className="profile-section-heading"><span className="profile-section-icon profile-icon-sand"><Headphones aria-hidden="true" /></span><div><h3>声音设置</h3><p>试听设备的中文语音朗读效果。</p></div></div>
        <button type="button" className="profile-action-button" onClick={playVoiceSample}><Volume2 aria-hidden="true" /> 播放语音示例</button>
        {voiceNotice && <p className="profile-footnote" role="status">{voiceNotice}</p>}
      </section>

      <section className="profile-section panel">
        <div className="profile-section-heading"><span className="profile-section-icon"><UsersRound aria-hidden="true" /></span><div><h3>家庭成员</h3><p>家属只能查看您明确授权的故事。</p></div></div>
        <div className="profile-readonly-note"><LockKeyhole aria-hidden="true" /> 家庭邀请功能尚未接入，您的内容不会自动对家属开放。</div>
      </section>

      <section className="profile-section panel">
        <div className="profile-section-heading"><span className="profile-section-icon profile-icon-sage"><ShieldCheck aria-hidden="true" /></span><div><h3>隐私与授权</h3><p>默认仅本人可见；您可以在每篇故事中单独管理授权。</p></div></div>
        <Link className="profile-section-link" href="/stories">查看故事与分享设置 <ArrowRight aria-hidden="true" /></Link>
      </section>

      <section className="profile-support">
        <div><strong>需要帮助吗？</strong><p>您可以随时离开，或联系信任的家人一起使用。</p></div>
        <button type="button" onClick={() => void leave()}><LogOut aria-hidden="true" /> 退出{demo ? "演示" : "登录"}</button>
      </section>
      <p className="profile-safety-note"><Mic2 aria-hidden="true" /> 人生回响不是医疗或心理诊断服务。您可以随时暂停或结束讲述。</p>
    </div>
  </AppShell>
}
