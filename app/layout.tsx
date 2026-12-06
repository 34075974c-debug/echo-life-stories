import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { EchoProvider } from '@/components/echo/store'
import './globals.css'
import '@/components/echo/echo.css'

export const metadata: Metadata = {
  title: '人生回响 Echo｜让记忆被听见，让人生被看见',
  description: '用一场温柔的对话，留住那些不该被遗忘的人生故事。人生回响是一款尊重隐私、由本人确认的回忆录与家庭记忆传承产品。',
  applicationName: '人生回响 Echo',
  generator: 'v0.app',
  icons: { icon: '/icon.svg', apple: '/apple-icon.png' },
}

export const viewport: Viewport = {
  colorScheme: 'light',
  themeColor: '#f7f3ea',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 3,
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN" data-scroll-behavior="smooth"><head><link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" /><link href="https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;500;600;700&family=Noto+Serif+SC:wght@400;500&display=swap" rel="stylesheet" /></head><body className="antialiased"><EchoProvider>{children}</EchoProvider>{process.env.NODE_ENV === 'production' && <Analytics />}</body></html>
}
