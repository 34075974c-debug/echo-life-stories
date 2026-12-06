import { randomBytes, randomUUID } from "node:crypto"
import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const storyId = typeof body.storyId === "string" ? body.storyId : ""
    const permission = body.permission
    if (!/^[0-9a-f-]{36}$/i.test(storyId) || !["family", "link"].includes(permission)) {
      return NextResponse.json({ error: "分享信息不正确。" }, { status: 400 })
    }

    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: "请先登录，再管理故事授权。" }, { status: 401 })

    const { data: story, error: storyError } = await supabase.from("stories")
      .select("id,status")
      .eq("id", storyId)
      .eq("user_id", user.id)
      .maybeSingle()
    if (storyError) return NextResponse.json({ error: "暂时无法核对故事权限。" }, { status: 503 })
    if (!story || story.status !== "confirmed") return NextResponse.json({ error: "只有本人确认的故事可以分享。" }, { status: 403 })

    const now = new Date().toISOString()
    const { error: revokeError } = await supabase.from("story_shares")
      .update({ revoked_at: now })
      .eq("story_id", storyId)
      .eq("owner_id", user.id)
      .is("revoked_at", null)
    if (revokeError) return NextResponse.json({ error: "无法更新现有授权，请稍后重试。" }, { status: 503 })

    const token = randomBytes(32).toString("base64url")
    const shareId = randomUUID()
    const { error: insertError } = await supabase.from("story_shares").insert({
      id: shareId,
      story_id: storyId,
      owner_id: user.id,
      share_token: token,
      permission,
      expires_at: null,
      revoked_at: null,
      created_at: now,
    })
    if (insertError) return NextResponse.json({ error: "无法保存分享授权，请稍后重试。" }, { status: 503 })

    const { error: auditError } = await supabase.from("audit_logs").insert({
      id: randomUUID(), actor_id: user.id, resource_type: "story", resource_id: storyId, action: `share_${permission}`, created_at: now,
    })
    if (auditError) {
      await supabase.from("story_shares").update({ revoked_at: new Date().toISOString() }).eq("id", shareId).eq("owner_id", user.id)
      return NextResponse.json({ error: "授权操作记录未能保存，因此没有启用分享。请稍后重试。" }, { status: 503 })
    }

    const shareUrl = permission === "link" ? new URL(`/share/${token}`, request.url).toString() : null
    return NextResponse.json({ shareUrl, permission })
  } catch {
    return NextResponse.json({ error: "请求格式不正确。" }, { status: 400 })
  }
}
