import Link from "next/link"
import { ArrowLeft, BookOpen, Leaf, LockKeyhole } from "lucide-react"
import { LoginForm } from "@/components/echo/login-form"

export default function LoginPage() {
  return <main className="login-page">
    <Link href="/" className="login-back"><ArrowLeft /> 回到首页</Link>
    <div className="login-illustration"><div className="login-art"><div className="login-book"><BookOpen /><span>人生<br />回响</span></div><span className="login-leaf leaf-one"><Leaf /></span><span className="login-leaf leaf-two"><Leaf /></span><span className="login-art-caption">留一盏灯，给那些想起的时刻</span></div><p>不必准备好整个人生。<br />只要有一个想说起的故事，就可以开始。</p></div>
    <section className="login-card"><div className="login-brand"><span className="brand-mark"><BookOpen /></span><span>人生回响 <i>Echo</i></span></div><div className="login-heading"><span className="page-eyebrow">WELCOME TO ECHO</span><h1>回到您的故事里。</h1><p>登录后继续保存与整理，或先体验演示。</p></div><LoginForm /><div className="login-privacy"><LockKeyhole /><span>您的故事默认仅本人可见，分享由您决定。</span></div></section>
  </main>
}
