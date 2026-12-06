"use client"

import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { BookOpen, ChevronDown, CircleHelp, House, Library, LogOut, Menu, Mic2, ShieldCheck, UserRound, UsersRound } from "lucide-react"
import { useState } from "react"
import { useEcho } from "./store"

const elderNav = [
  { href: "/elder", label: "我的首页", icon: House },
  { href: "/stories", label: "人生故事集", icon: Library },
  { href: "/book", label: "人生故事书", icon: BookOpen },
  { href: "/profile", label: "个人中心", icon: UserRound },
]

export function AppShell({ children, eyebrow, title, description }: { children: React.ReactNode; eyebrow?: string; title?: string; description?: string }) {
  const pathname = usePathname()
  const router = useRouter()
  const { role, demo, displayName, signOut, createConversation } = useEcho()
  const [menuOpen, setMenuOpen] = useState(false)
  const isElder = role === "elder"
  const isFamily = role === "family"
  const isStaff = role === "social_worker" || role === "admin"
  const nav = isFamily ? [{ href: "/family", label: "家庭记忆", icon: UsersRound }] : isStaff ? [{ href: "/admin", label: "授权服务台", icon: ShieldCheck }] : elderNav

  async function leave() {
    if (demo) router.push("/")
    else { await signOut(); router.push("/") }
  }

  return <div className="workspace">
    <aside className="sidebar">
      <Link href="/elder" className="brand workspace-brand"><span className="brand-mark"><BookOpen /></span><span>人生回响 <i>Echo</i></span></Link>
      <div className="side-rule" />
      <div className="side-label">我的空间</div>
      <nav className="side-nav" aria-label="工作台导航">{nav.map((item) => { const Icon = item.icon; return <Link key={item.href} href={item.href} aria-current={pathname === item.href ? "page" : undefined} className={`side-link ${pathname === item.href ? "is-active" : ""}`}><Icon aria-hidden="true" /><span>{item.label}</span>{pathname === item.href && <span className="side-indicator" />}</Link> })}</nav>
      {role === "elder" && <div className="side-start"><div className="side-start-icon"><Mic2 /></div><p>一个画面，<br />就可以开始。</p><Link href="/elder">开始讲述 <span>→</span></Link></div>}
      {isFamily && <div className="side-start family-side"><div className="side-start-icon"><HeartMark /></div><p>家人的故事，<br />由他们授权分享。</p><Link href="/family">查看已授权内容 <span>→</span></Link></div>}
      <div className="sidebar-bottom"><Link href={demo ? "/demo" : "/login"}><CircleHelp /><span>{demo ? "演示说明" : "帮助与说明"}</span></Link><button type="button" onClick={() => void leave()}><LogOut /><span>{demo ? "退出演示" : "退出登录"}</span></button></div>
    </aside>
    <div className="workspace-main">
      <header className="workspace-topbar">{!isElder && <button className="mobile-menu-button" aria-label="打开导航菜单" aria-expanded={menuOpen} onClick={() => setMenuOpen((open) => !open)}><Menu /></button>}<div className="breadcrumbs"><Link href="/elder">人生回响</Link><span>/</span><span>{title || (pathname.startsWith("/stories") ? "人生故事" : pathname === "/book" ? "故事书" : pathname === "/family" ? "家庭记忆" : pathname === "/admin" ? "授权服务台" : pathname === "/profile" ? "个人中心" : "我的首页")}</span></div><div className="topbar-right">{demo && <span className="demo-pill"><span /> 演示模式</span>}<div className="user-chip"><span className="user-avatar">{displayName.slice(0, 1)}</span><span className="user-name">{displayName}</span><ChevronDown aria-hidden="true" /></div></div></header>
      {menuOpen && <nav className="mobile-nav" aria-label="移动端导航">{nav.map((item) => <Link key={item.href} href={item.href} onClick={() => setMenuOpen(false)}>{item.label}</Link>)}</nav>}
      <main className="workspace-content">{(title || description || eyebrow) && <div className="page-heading">{eyebrow && <div className="page-eyebrow">{eyebrow}</div>}{title && <h1>{title}</h1>}{description && <p>{description}</p>}</div>}{children}</main>
      <footer className="workspace-footer"><span>人生回响 <i>Echo</i></span><span>您的故事由您保管。分享授权可随时撤回。</span></footer>
    </div>
    {isElder && <nav className="mobile-bottom-nav" aria-label="老人端主导航"><Link href="/elder" aria-current={pathname === "/elder" ? "page" : undefined}><House aria-hidden="true" /><span>首页</span></Link><button type="button" className="mobile-nav-start" onClick={async () => { const id = await createConversation(); router.push(`/conversation/${id}`) }}><span className="mobile-nav-mic"><Mic2 aria-hidden="true" /></span><span>开始讲述</span></button><Link href="/stories" aria-current={pathname.startsWith("/stories") ? "page" : undefined}><Library aria-hidden="true" /><span>我的故事</span></Link><Link href="/profile" aria-current={pathname === "/profile" ? "page" : undefined}><UserRound aria-hidden="true" /><span>个人中心</span></Link></nav>}
  </div>
}

function HeartMark() { return <span className="heart-mark">♡</span> }
