import { NextResponse } from "next/server"
import { allowPublicAiRequest } from "@/lib/ai"
import { completeArkChat, getArkErrorDetails, interviewSystemPrompt } from "@/lib/ark"

export const runtime = "nodejs"

export async function POST(request: Request) {
  if (!allowPublicAiRequest(request, "ark-chat-legacy", 12)) {
    return NextResponse.json({ error: "体验次数有些多，请稍等一分钟再继续。", status: 429 }, { status: 429 })
  }

  try {
    const body: unknown = await request.json()
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "请求格式不正确。", status: 400 }, { status: 400 })
    }
    const { input, history } = body as Record<string, unknown>
    if (typeof input !== "string" || !input.trim() || input.length > 6000 || (history !== undefined && !Array.isArray(history))) {
      return NextResponse.json({ error: "请提供有效的讲述内容和对话历史。", status: 400 }, { status: 400 })
    }
    const messages = [...((history ?? []) as unknown[]), { role: "user", content: input }]
    if (messages.length > 60) return NextResponse.json({ error: "对话上下文过长，请分段讲述。", status: 413 }, { status: 413 })
    const normalized: { role: "user" | "assistant"; content: string }[] = messages.map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) throw new Error("INVALID_MESSAGES")
      const message = item as Record<string, unknown>
      if ((message.role !== "user" && message.role !== "assistant") || typeof message.content !== "string" || message.content.length > 6000) throw new Error("INVALID_MESSAGES")
      return { role: message.role as "user" | "assistant", content: message.content as string }
    })
    const reply = await completeArkChat([{ role: "system", content: interviewSystemPrompt }, ...normalized])
    return NextResponse.json({ reply, model: "doubao-seed-2-1-pro-260915" })
  } catch (cause) {
    if (cause instanceof Error && cause.message === "INVALID_MESSAGES") {
      return NextResponse.json({ error: "对话内容格式不正确。", status: 400 }, { status: 400 })
    }
    const details = getArkErrorDetails(cause)
    return NextResponse.json({ error: details.message, status: details.status }, { status: details.status })
  }
}
