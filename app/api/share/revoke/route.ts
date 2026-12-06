import { randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const storyId = typeof body.storyId === "string" ? body.storyId : ""
    if (!/^[0-9a-f-]{36}$/i.test(storyId)) return NextResponse.json({ error: "故事编号不正确。" }, { status: 400 })

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "请先登录，再管理故事授权。" }, { status: 401 })

    const now = new Date().toISOString()
    const { data, error } = await supabase.from("story_shares")
      .update({ revoked_at: now })
      .eq("story_id", storyId)
      .eq("owner_id", user.id)
      .is("revoked_at", null)
      .select("id")
    if (error) return NextResponse.json({ error: "撤回授权失败，请稍后重试。" }, { status: 503 })
    if (!data?.length) return NextResponse.json({ revoked: true })

    const { error: auditError } = await supabase.from("audit_logs").insert({
      id: randomUUID(), actor_id: user.id, resource_type: "story", resource_id: storyId, action: "share_revoked", created_at: now,
    })
    if (auditError) return NextResponse.json({ revoked: true, warning: "授权已撤回，但操作记录未能保存。" }, { status: 200 })
    return NextResponse.json({ revoked: true })
  } catch {
    return NextResponse.json({ error: "请求格式不正确。" }, { status: 400 })
  }
}
