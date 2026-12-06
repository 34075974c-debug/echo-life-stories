"use client"

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client"
import type { Conversation, DemoRole, Message, Story } from "./data"

type EchoContextValue = {
  stories: Story[]
  conversations: Conversation[]
  role: DemoRole
  demo: boolean
  ready: boolean
  userId: string | null
  displayName: string
  error: string | null
  enterDemo: (role?: DemoRole) => void
  clearError: () => void
  createConversation: () => Promise<string>
  appendMessage: (conversationId: string, message: Message) => Promise<void>
  syncPersistedMessages: (conversationId: string, messages: Message[]) => void
  finishConversation: (conversationId: string) => Promise<void>
  createStory: (conversationId: string) => Promise<string>
  updateStory: (id: string, updates: Partial<Pick<Story, "title" | "content" | "summary" | "category" | "occurredAt">>) => Promise<void>
  confirmStory: (id: string) => Promise<void>
  updatePermission: (id: string, permission: "private" | "family" | "link") => Promise<string | null>
  revokeShare: (id: string) => Promise<void>
  signOut: () => Promise<void>
}

const EchoContext = createContext<EchoContextValue | null>(null)
const STORAGE_KEY = "echo-demo-session-v1"
const DEMO_ONLY_KEY = "echo-demo-only-v1"
const welcome = "您好，欢迎来到人生回响。今天您想聊些什么？可以是一段往事、一个人、一件小事，也可以只是突然想起的一个画面。"

function sampleStories(): Story[] {
  return [
    {
      id: "demo-family-story", title: "院子里的那棵枣树", summary: "夏天的树荫、熟透的枣子，还有一家人围坐的傍晚。", content: "小时候，院子里有一棵枣树。每年夏天，树荫落在院墙边，家里人会把小凳子搬出来，坐在树下乘凉。枣子熟了的时候，大家一起把它们摘下来，装进竹篮里。那时候没有什么特别的安排，只是觉得一家人都在身边，日子就很踏实。", category: "家庭生活", occurredAt: "小时候", status: "confirmed", createdAt: "2026-10-09T08:30:00.000Z", confirmedAt: "2026-10-09T08:30:00.000Z", permission: "family",
    },
    {
      id: "demo-private-story", title: "第一次独自坐火车", summary: "一趟有些紧张、也让人记了很久的旅程。", content: "那年我第一次一个人坐火车。车站里人很多，我把车票放在上衣口袋里，时不时摸一下，确认它还在。火车开动以后，窗外的房子慢慢往后退，我心里既有一点紧张，也有一点说不清的期待。", category: "青春往事", occurredAt: "年轻时", status: "reviewing", createdAt: "2026-10-05T08:30:00.000Z", permission: "private",
    },
    {
      id: "demo-book-story", title: "父亲的木工桌", summary: "关于一张旧木桌，以及父亲安静做事的样子。", content: "父亲在窗边有一张木工桌。桌面上留着一道一道浅浅的划痕，旁边总放着几把用旧的工具。我记得他做东西时很专注，刨木头的声音不急不慢。偶尔他会让我递一件工具给他，我便觉得自己也参与了那件小小的工作。", category: "难忘的人", occurredAt: "记忆中的小时候", status: "confirmed", createdAt: "2026-09-28T08:30:00.000Z", confirmedAt: "2026-09-28T08:30:00.000Z", permission: "private",
    },
  ]
}

function mapStory(row: Record<string, unknown>): Story {
  return {
    id: String(row.id), title: String(row.title ?? "未命名故事"), summary: String(row.summary ?? ""), content: String(row.content ?? ""), category: String(row.category ?? "其他"),
    occurredAt: row.occurred_at ? String(row.occurred_at) : null, status: (row.status as Story["status"]) ?? "draft", createdAt: String(row.created_at ?? new Date().toISOString()),
    confirmedAt: row.confirmed_at ? String(row.confirmed_at) : null, conversationId: row.conversation_id ? String(row.conversation_id) : null,
  }
}

export function EchoProvider({ children }: { children: ReactNode }) {
  const [stories, setStories] = useState<Story[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [role, setRole] = useState<DemoRole>("elder")
  const [demo, setDemo] = useState(true)
  const [ready, setReady] = useState(false)
  const [userId, setUserId] = useState<string | null>(null)
  const [displayName, setDisplayName] = useState("访客");
  const [error, setError] = useState<string | null>(null)

  const loadSignedInData = useCallback(async (id: string) => {
    const supabase = createClient()
    const [storyResult, conversationResult, shareResult] = await Promise.all([
      supabase.from("stories").select("id,title,summary,content,category,occurred_at,status,created_at,confirmed_at,conversation_id").eq("user_id", id).order("created_at", { ascending: false }),
      supabase.from("conversations").select("id,title,status,started_at,ended_at").eq("user_id", id).order("started_at", { ascending: false }).limit(20),
      supabase.from("story_shares").select("story_id,share_token,permission,created_at").eq("owner_id", id).is("revoked_at", null).order("created_at", { ascending: false }),
    ])
    if (storyResult.error) throw storyResult.error
    if (conversationResult.error) throw conversationResult.error
    if (shareResult.error) throw shareResult.error
    const rows = conversationResult.data ?? []
    const messageResult = rows.length ? await supabase.from("messages").select("id,conversation_id,role,content,input_type,created_at").in("conversation_id", rows.map((row) => row.id)).order("created_at") : { data: [], error: null }
    if (messageResult.error) throw messageResult.error
    const activeShares = new Map<string, { permission: Story["permission"]; share_token: string }>()
    for (const share of shareResult.data ?? []) {
      if (!activeShares.has(share.story_id)) activeShares.set(share.story_id, { permission: share.permission as Story["permission"], share_token: share.share_token })
    }
    setStories((storyResult.data ?? []).map((row) => {
      const story = mapStory(row as unknown as Record<string, unknown>)
      const share = activeShares.get(story.id)
      return { ...story, permission: share?.permission ?? "private", shareUrl: share?.permission === "link" ? `${window.location.origin}/share/${share.share_token}` : null }
    }))
    setConversations(rows.map((row) => ({
      id: row.id, title: row.title, status: row.status, startedAt: row.started_at, endedAt: row.ended_at,
      messages: (messageResult.data ?? []).filter((message) => message.conversation_id === row.id).map((message) => ({ id: message.id, role: message.role, content: message.content, createdAt: message.created_at, inputType: message.input_type })),
    })) as Conversation[])
  }, [])

  useEffect(() => {
    let active = true
    async function initialize() {
      let stored: { role?: DemoRole; stories?: Story[]; conversations?: Conversation[] } | null = null
      let forceDemo = window.location.pathname === "/demo"
      try {
        const raw = sessionStorage.getItem(STORAGE_KEY)
        stored = raw ? JSON.parse(raw) : null
        forceDemo = forceDemo || sessionStorage.getItem(DEMO_ONLY_KEY) === "1"
      } catch {
        stored = null
      }
      if (stored && active) {
        setRole(stored.role ?? "elder")
        setStories(stored.stories ?? sampleStories())
        setConversations(stored.conversations ?? [])
      } else if (active) setStories(sampleStories())

      if (forceDemo && active) {
        setUserId(null)
        setDisplayName("林阿姨")
        setDemo(true)
        setReady(true)
        return
      }

      if (isSupabaseConfigured()) {
        try {
          const supabase = createClient()
          const { data: { user } } = await supabase.auth.getUser()
          if (user && active) {
            setUserId(user.id)
            setDisplayName(user.user_metadata?.display_name || user.email?.split("@")[0] || "您好")
            setRole("elder")
            setDemo(false)
            await loadSignedInData(user.id)
          }
          supabase.auth.onAuthStateChange((_event, session) => {
            if (!active) return
            if (session?.user) {
              setUserId(session.user.id)
              setDisplayName(session.user.user_metadata?.display_name || session.user.email?.split("@")[0] || "您好")
              setDemo(false)
              void loadSignedInData(session.user.id).catch(() => setError("无法读取云端故事，请稍后重试。"))
            } else {
              setUserId(null)
              setDemo(true)
            }
          })
        } catch {
          if (active) setError("无法连接 Supabase。您仍可继续使用明确标注的演示模式。")
        }
      }
      if (active) setReady(true)
    }
    void initialize()
    return () => { active = false }
  }, [loadSignedInData])

  useEffect(() => {
    if (!ready || !demo) return
    try { sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ role, stories, conversations })) } catch { setError("本次会话暂时无法保存到浏览器。") }
  }, [ready, demo, role, stories, conversations])

  const enterDemo = useCallback((selectedRole: DemoRole = "elder") => {
    setUserId(null)
    setDisplayName(selectedRole === "elder" ? "林阿姨" : selectedRole === "family" ? "林先生" : selectedRole === "social_worker" ? "社工演示账号" : "管理演示账号")
    setRole(selectedRole)
    setDemo(true)
    setStories((current) => current.length ? current : sampleStories())
    try {
      sessionStorage.setItem(DEMO_ONLY_KEY, "1")
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ role: selectedRole, stories: stories.length ? stories : sampleStories(), conversations }))
    } catch { /* The in-memory demo remains available. */ }
  }, [stories, conversations])

  const createConversation = useCallback(async () => {
    const id = crypto.randomUUID()
    const now = new Date().toISOString()
    const initial: Conversation = { id, title: "一段人生回忆", status: "active", startedAt: now, messages: [{ id: crypto.randomUUID(), role: "assistant", content: welcome, createdAt: now }] }
    if (!demo && userId) {
      const supabase = createClient()
      const { data, error: insertError } = await supabase.from("conversations").insert({ id, user_id: userId, title: initial.title, status: "active" }).select("id").single()
      if (insertError) throw insertError
      initial.id = data.id
      const { error: messageError } = await supabase.from("messages").insert({ conversation_id: data.id, user_id: userId, role: "assistant", content: welcome })
      if (messageError) throw messageError
    }
    setConversations((current) => [initial, ...current])
    return initial.id
  }, [demo, userId])

  const appendMessage = useCallback(async (conversationId: string, message: Message) => {
    setConversations((current) => current.map((conversation) => conversation.id === conversationId ? { ...conversation, messages: [...conversation.messages, message] } : conversation))
    if (!demo && userId) {
      const supabase = createClient()
      const { error: insertError } = await supabase.from("messages").insert({ id: message.id, conversation_id: conversationId, user_id: userId, role: message.role, content: message.content, input_type: message.inputType ?? "text" })
      if (insertError) { setError("这条讲述尚未同步到云端，请检查连接后重试。"); throw insertError }
    }
  }, [demo, userId])

  const syncPersistedMessages = useCallback((conversationId: string, messages: Message[]) => {
    setConversations((current) => current.map((conversation) => {
      if (conversation.id !== conversationId) return conversation
      const byId = new Map(conversation.messages.map((message) => [message.id, message]))
      for (const message of messages) byId.set(message.id, message)
      return { ...conversation, messages: [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt)) }
    }))
  }, [])

  const finishConversation = useCallback(async (conversationId: string) => {
    if (!demo && userId) {
      const supabase = createClient()
      const { error: updateError } = await supabase.from("conversations").update({ status: "completed", ended_at: new Date().toISOString() }).eq("id", conversationId).eq("user_id", userId)
      if (updateError) throw updateError
    }
    setConversations((current) => current.map((conversation) => conversation.id === conversationId ? { ...conversation, status: "completed", endedAt: new Date().toISOString() } : conversation))
  }, [demo, userId])

  const createStory = useCallback(async (conversationId: string) => {
    const conversation = conversations.find((item) => item.id === conversationId)
    if (!conversation) throw new Error("找不到这段对话")
    const response = await fetch("/api/ai/generate-story", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ messages: conversation.messages.map(({ role: messageRole, content }) => ({ role: messageRole, content })) }) })
    const result = await response.json()
    if (!response.ok) throw new Error(result.error || `暂时无法整理故事（HTTP ${response.status}），请稍后再试。`)
    const story: Story = { id: crypto.randomUUID(), conversationId, title: result.title, summary: result.summary, content: result.content, category: result.category, occurredAt: result.time_reference || null, status: "reviewing", createdAt: new Date().toISOString(), permission: "private" }
    if (!demo && userId) {
      const supabase = createClient()
      const { data, error: insertError } = await supabase.from("stories").insert({ id: story.id, user_id: userId, conversation_id: conversationId, title: story.title, summary: story.summary, content: story.content, category: story.category, occurred_at: story.occurredAt, status: story.status }).select("id").single()
      if (insertError) throw insertError
      story.id = data.id
    }
    setStories((current) => [story, ...current])
    return story.id
  }, [conversations, demo, userId])

  const updateStory = useCallback(async (id: string, updates: Partial<Pick<Story, "title" | "content" | "summary" | "category" | "occurredAt">>) => {
    const patch: Partial<Story> = { ...updates }
    if (!demo && userId) {
      const supabase = createClient()
      const { error: updateError } = await supabase.from("stories").update({ title: updates.title, content: updates.content, summary: updates.summary, category: updates.category, occurred_at: updates.occurredAt, updated_at: new Date().toISOString() }).eq("id", id).eq("user_id", userId)
      if (updateError) throw updateError
    }
    setStories((current) => current.map((story) => story.id === id ? { ...story, ...patch } : story))
  }, [demo, userId])

  const confirmStory = useCallback(async (id: string) => {
    const confirmedAt = new Date().toISOString()
    if (!demo && userId) {
      const supabase = createClient()
      const { error: updateError } = await supabase.from("stories").update({ status: "confirmed", confirmed_at: confirmedAt }).eq("id", id).eq("user_id", userId)
      if (updateError) throw updateError
    }
    setStories((current) => current.map((story) => story.id === id ? { ...story, status: "confirmed", confirmedAt } : story))
  }, [demo, userId])

  const updatePermission = useCallback(async (id: string, permission: "private" | "family" | "link") => {
    if (permission === "private") {
      await revokeShare(id)
      setStories((current) => current.map((story) => story.id === id ? { ...story, permission, shareUrl: null } : story))
      return null
    }
    if (!demo && userId) {
      const response = await fetch("/api/share/create", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ storyId: id, permission }) })
      const payload = await response.json()
      if (!response.ok) throw new Error(payload.error || "无法创建分享链接")
      setStories((current) => current.map((story) => story.id === id ? { ...story, permission, shareUrl: payload.shareUrl } : story))
      return payload.shareUrl as string
    }
    const shareUrl = `${window.location.origin}/share/demo-${encodeURIComponent(id)}`
    setStories((current) => current.map((story) => story.id === id ? { ...story, permission, shareUrl } : story))
    return shareUrl
  }, [demo, userId])

  const revokeShare = useCallback(async (id: string) => {
    if (!demo && userId) {
      const response = await fetch("/api/share/revoke", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ storyId: id }) })
      if (!response.ok) throw new Error("撤销授权失败，请稍后再试。")
    }
    setStories((current) => current.map((story) => story.id === id ? { ...story, permission: "private", shareUrl: null } : story))
  }, [demo, userId])

  const signOut = useCallback(async () => {
    if (isSupabaseConfigured()) await createClient().auth.signOut()
    setUserId(null)
    setDemo(true)
    setRole("elder")
    setStories(sampleStories())
    setConversations([])
  }, [])

  const value = useMemo(() => ({ stories, conversations, role, demo, ready, userId, displayName, error, enterDemo, clearError: () => setError(null), createConversation, appendMessage, syncPersistedMessages, finishConversation, createStory, updateStory, confirmStory, updatePermission, revokeShare, signOut }), [stories, conversations, role, demo, ready, userId, displayName, error, enterDemo, createConversation, appendMessage, syncPersistedMessages, finishConversation, createStory, updateStory, confirmStory, updatePermission, revokeShare, signOut])
  return <EchoContext.Provider value={value}>{children}</EchoContext.Provider>
}

export function useEcho() {
  const context = useContext(EchoContext)
  if (!context) throw new Error("useEcho 必须在 EchoProvider 内使用")
  return context
}
