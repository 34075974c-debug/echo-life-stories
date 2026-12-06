export const categories = [
  "童年记忆", "求学岁月", "青春往事", "工作经历", "爱情与婚姻", "家庭生活", "亲情", "友情", "人生转折", "难忘的人", "故乡", "兴趣爱好", "人生感悟", "其他",
]

export type Message = {
  id: string
  role: "user" | "assistant"
  content: string
  createdAt: string
  inputType?: "text" | "audio"
}

export type Conversation = {
  id: string
  title: string
  status: "active" | "paused" | "completed"
  startedAt: string
  endedAt?: string | null
  messages: Message[]
}

export type Story = {
  id: string
  conversationId?: string | null
  title: string
  summary: string
  content: string
  category: string
  occurredAt?: string | null
  status: "draft" | "reviewing" | "confirmed" | "archived"
  createdAt: string
  confirmedAt?: string | null
  permission?: "private" | "family" | "link"
  shareUrl?: string | null
  audioUrl?: string | null
  photoUrl?: string | null
}

export type DemoRole = "elder" | "family" | "social_worker" | "admin"

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "long", day: "numeric" }).format(new Date(value))
}
