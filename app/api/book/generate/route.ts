import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    if (!Array.isArray(body.storyIds) || body.storyIds.length === 0 || body.storyIds.length > 100 || body.storyIds.some((id: unknown) => typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id))) {
      return NextResponse.json({ error: "请选择至少一篇本人确认的故事。" }, { status: 400 })
    }
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "请先登录。" }, { status: 401 })

    const { data, error } = await supabase.from("stories")
      .select("id,title,summary,content,category,occurred_at,confirmed_at")
      .eq("user_id", user.id)
      .eq("status", "confirmed")
      .in("id", body.storyIds)
    if (error) return NextResponse.json({ error: "暂时无法读取已确认的故事。" }, { status: 503 })
    const byId = new Map((data ?? []).map((story) => [story.id, story]))
    const chapters = body.storyIds.flatMap((id: string) => {
      const story = byId.get(id)
      return story ? [story] : []
    })
    if (!chapters.length) return NextResponse.json({ error: "没有找到可收入故事书的已确认内容。" }, { status: 400 })
    return NextResponse.json({
      title: typeof body.title === "string" ? body.title.slice(0, 80) : "人生回响",
      subtitle: typeof body.subtitle === "string" ? body.subtitle.slice(0, 80) : "我的人生故事",
      foreword: typeof body.foreword === "string" ? body.foreword.slice(0, 1000) : "每一段经历，都值得被认真珍藏。",
      chapters,
      generatedAt: new Date().toISOString(),
    })
  } catch {
    return NextResponse.json({ error: "请求格式不正确。" }, { status: 400 })
  }
}
