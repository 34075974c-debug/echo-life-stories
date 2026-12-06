"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { ArrowRight, Check, Eye, EyeOff, LockKeyhole, Mail, Mic2, UsersRound, ShieldCheck, BriefcaseBusiness } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useEcho } from "./store"
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client"
import type { DemoRole } from "./data"

const demoRoles: { role: DemoRole; label: string; icon: typeof Mic2 }[] = [
  { role: "elder", label: "老人体验", icon: Mic2 },
  { role: "family", label: "家属体验", icon: UsersRound },
  { role: "social_worker", label: "社工体验", icon: BriefcaseBusiness },
  { role: "admin", label: "管理体验", icon: ShieldCheck },
]

export function LoginForm() {
  const router = useRouter()
  const { enterDemo } = useEcho()
  const [mode, setMode] = useState<"login" | "signup">("login")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [displayName, setDisplayName] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [error, setError] = useState("")

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(""); setMessage(""); setBusy(true)
    if (!isSupabaseConfigured()) {
      setError("Supabase 尚未配置。您可以先使用演示体验，真实登录暂不可用。")
      setBusy(false)
      return
    }
    const supabase = createClient()
    try {
      if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email, password })
        if (authError) throw authError
        router.push("/elder")
      } else {
        const { data, error: authError } = await supabase.auth.signUp({
          email, password,
          options: {
            emailRedirectTo: process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL ?? `${window.location.origin}/auth/callback`,
            data: { display_name: displayName.trim() },
          },
        })
        if (authError) throw authError
        if (data.session) router.push("/elder")
        else setMessage("注册已提交。请查看邮箱并完成验证后，再回来登录。")
      }
    } catch (cause) {
      const text = cause instanceof Error ? cause.message : ""
      if (/confirm|verification/i.test(text)) setError("请先完成邮箱验证，再登录。")
      else if (/weak password/i.test(text)) setError("密码至少需要满足 Supabase 的密码安全要求。")
      else if (/rate limit|too many/i.test(text)) setError("尝试次数较多，请稍后再试。")
      else setError("邮箱或密码不正确，请检查后重试。")
    } finally { setBusy(false) }
  }

  function chooseDemo(role: DemoRole) { enterDemo(role); router.push(role === "family" ? "/family" : role === "social_worker" || role === "admin" ? "/admin" : "/elder") }

  return <div className="login-form-wrap">
    <div className="login-tabs" role="tablist" aria-label="登录或注册"><button type="button" aria-selected={mode === "login"} onClick={() => { setMode("login"); setError(""); setMessage("") }}>登录</button><button type="button" aria-selected={mode === "signup"} onClick={() => { setMode("signup"); setError(""); setMessage("") }}>注册新账户</button></div>
    <form className="login-form" onSubmit={(event) => void submit(event)}>
      {mode === "signup" && <div className="form-field"><label htmlFor="display-name">您的称呼</label><input id="display-name" className="field-control" autoComplete="name" value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="例如：林阿姨" required /></div>}
      <div className="form-field"><label htmlFor="email">邮箱</label><div className="login-input-icon"><Mail /><input id="email" className="field-control" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="name@example.com" required /></div></div>
      <div className="form-field"><label htmlFor="password">密码</label><div className="login-input-icon password-control"><LockKeyhole /><input id="password" className="field-control" type={showPassword ? "text" : "password"} autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="至少 8 位" required /><button type="button" aria-label={showPassword ? "隐藏密码" : "显示密码"} onClick={() => setShowPassword((value) => !value)}>{showPassword ? <EyeOff /> : <Eye />}</button></div></div>
      {error && <p className="form-feedback form-error" role="alert">{error}</p>}{message && <p className="form-feedback form-success" role="status"><Check />{message}</p>}
      <Button className="login-submit" type="submit" disabled={busy}>{busy ? "正在处理…" : mode === "login" ? "登录我的空间" : "创建账户"}<ArrowRight /></Button>
      <p className="login-mode-note">{mode === "signup" ? "创建账户即表示您同意以本人确认的方式保存故事。" : "手机号登录暂未接入，当前支持邮箱与密码。"}</p>
    </form>
    <div className="demo-access"><div className="demo-access-heading"><span>先体验一下</span><span>无需注册 · 演示数据</span></div><div className="demo-role-grid">{demoRoles.map(({ role, label, icon: Icon }) => <button type="button" key={role} className="demo-role" onClick={() => chooseDemo(role)}><Icon /><span>{label}</span><ArrowRight className="demo-role-arrow" /></button>)}</div><p>演示故事仅存在于当前浏览器标签页，不会冒充真实用户内容。</p></div>
  </div>
}
