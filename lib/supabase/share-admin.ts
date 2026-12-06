import "server-only"
import { createServerClient } from "@supabase/ssr"

function createShareAdminClient() {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error("分享读取服务尚未配置")
  return createServerClient(url, key, {
    cookies: { getAll: () => [], setAll: () => {} },
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  })
}

export type SharedStory = {
  title: string
  summary: string
  content: string
  category: string
  occurredAt: string | null
  confirmedAt: string | null
  author: string
  photoUrl: string | null
  audioUrl: string | null
}

export async function resolveSharedStory(token: string): Promise<SharedStory | null> {
  if (!/^[A-Za-z0-9_-]{40,64}$/.test(token)) return null
  let supabase
  try { supabase = createShareAdminClient() } catch { return null }

  const { data: share, error: shareError } = await supabase.from("story_shares")
    .select("story_id,permission,expires_at,revoked_at")
    .eq("share_token", token)
    .eq("permission", "link")
    .is("revoked_at", null)
    .maybeSingle()
  if (shareError || !share || (share.expires_at && new Date(share.expires_at).getTime() <= Date.now())) return null

  const { data: story, error: storyError } = await supabase.from("stories")
    .select("id,user_id,title,summary,content,category,occurred_at,confirmed_at,status")
    .eq("id", share.story_id)
    .eq("status", "confirmed")
    .maybeSingle()
  if (storyError || !story) return null

  const [{ data: profile }, { data: media }] = await Promise.all([
    supabase.from("profiles").select("display_name").eq("id", story.user_id).maybeSingle(),
    supabase.from("media_assets").select("type,file_url").eq("story_id", story.id).eq("user_id", story.user_id),
  ])
  let photoUrl: string | null = null
  let audioUrl: string | null = null
  for (const asset of media ?? []) {
    const { data: signed } = await supabase.storage.from("echo-private").createSignedUrl(asset.file_url, 600)
    if (!signed?.signedUrl) continue
    if (asset.type === "photo" && !photoUrl) photoUrl = signed.signedUrl
    if (asset.type === "audio" && !audioUrl) audioUrl = signed.signedUrl
  }

  return {
    title: story.title,
    summary: story.summary ?? "",
    content: story.content,
    category: story.category ?? "其他",
    occurredAt: story.occurred_at,
    confirmedAt: story.confirmed_at,
    author: profile?.display_name || "一位人生讲述者",
    photoUrl,
    audioUrl,
  }
}
