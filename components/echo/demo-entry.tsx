"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { ArrowLeft, ArrowRight, BookOpen, Check, LockKeyhole, Mic2, Sparkles } from "lucide-react"
import { useEcho } from "./store"

const steps = [
  { icon: Mic2, title: "说一段回忆", description: "从一个画面、一件旧物或一个名字开始。" },
  { icon: Sparkles, title: "听 AI 温和回应", description: "由火山方舟豆包大模型实时生成，不用固定脚本。" },
  { icon: BookOpen, title: "整理并确认故事", description: "故事由您修改、核对，确认后再保存到本次演示。" },
]

export function DemoEntry() {
  const router = useRouter()
  const { enterDemo, createConversation } = useEcho()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState("")

  async function beginDemo() {
    if (busy) return
    setBusy(true)
    setError("")
    enterDemo("elder")
    try {
      const conversationId = await createConversation()
      router.push(`/conversation/${conversationId}`)
    } catch {
      setError("暂时无法开始体验，请再试一次。")
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen bg-background px-5 py-8 text-foreground sm:px-8 sm:py-12">
      <div className="mx-auto flex min-h-[calc(100vh-6rem)] max-w-6xl flex-col justify-between gap-14">
        <Link href="/" className="inline-flex w-fit items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-primary">
          <ArrowLeft aria-hidden="true" /> 回到产品介绍
        </Link>

        <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">
          <section aria-labelledby="demo-title" className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 text-xs tracking-[0.16em] text-muted-foreground">
              <span className="size-2 rounded-full bg-ring" /> 比赛演示 · 无需注册
            </div>
            <h1 id="demo-title" className="text-4xl leading-[1.35] tracking-wide text-primary sm:text-5xl">
              从一段回忆开始，<br />慢慢整理成故事。
            </h1>
            <p className="mt-6 max-w-xl text-base leading-8 text-muted-foreground sm:text-lg">
              试试人生回响的完整体验：说出一段往事，和记忆陪伴者聊几句，再把故事整理、修改并亲自确认。
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button type="button" className="button button-primary button-large" onClick={() => void beginDemo()} disabled={busy}>
                {busy ? "正在准备体验…" : "开始体验"} <ArrowRight aria-hidden="true" />
              </button>
              <span className="text-sm text-muted-foreground">不需要账号，也不会创建数据库记录</span>
            </div>
            {error && <p className="mt-4 text-sm text-destructive" role="alert">{error}</p>}
          </section>

          <section aria-label="体验流程" className="rounded-xl border border-border bg-card p-6 shadow-sm sm:p-8">
            <div className="mb-7 flex items-center gap-3 border-b border-border pb-5">
              <span className="grid size-11 place-items-center rounded-full bg-muted text-primary"><BookOpen aria-hidden="true" /></span>
              <div>
                <h2 className="font-medium text-foreground">一次完整的演示</h2>
                <p className="mt-1 text-sm text-muted-foreground">内容仅在当前浏览器会话临时保留</p>
              </div>
            </div>
            <ol className="grid gap-6">
              {steps.map(({ icon: Icon, title, description }, index) => (
                <li className="flex gap-4" key={title}>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-muted text-primary"><Icon aria-hidden="true" /></span>
                  <div className="pt-0.5">
                    <p className="font-medium text-foreground">{String(index + 1).padStart(2, "0")} · {title}</p>
                    <p className="mt-1 text-sm leading-6 text-muted-foreground">{description}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="mt-8 flex gap-3 border-t border-border pt-5 text-sm leading-6 text-muted-foreground">
              <LockKeyhole className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <p>讲述内容通过本应用服务端接口发送给火山方舟豆包大模型生成回复，演示内容不写入 Supabase 或其他数据库。</p>
            </div>
            <div className="mt-5 flex items-center gap-2 text-xs text-muted-foreground"><Check aria-hidden="true" /> 可随时离开，演示结束后不作为正式档案保存</div>
          </section>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5 text-xs text-muted-foreground">
          <span>人生回响 <i className="font-serif">Echo</i></span>
          <span>真实 AI 对话 · 临时会话 · 无需登录</span>
        </footer>
      </div>
    </main>
  )
}
