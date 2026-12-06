import { NextResponse } from "next/server"
import { allowPublicAiRequest } from "@/lib/ai"
import { getArkClient, getArkErrorDetails, getArkModel, interviewSystemPrompt, isArkConnectionError } from "@/lib/ark"

export const runtime = "nodejs"
export const maxDuration = 300

const upstreamTimeoutMs = 290_000
const maxConnectionRetries = 2
const retryBaseDelayMs = 500
const encoder = new TextEncoder()
type ChatMessage = { role: "user" | "assistant"; content: string }
type StreamEvent = { type: "delta"; content: string } | { type: "error"; status: number; message: string } | { type: "done" }

function eventFrame(event: StreamEvent) {
  return encoder.encode(`data: ${JSON.stringify(event)}\n\n`)
}

async function createArkStream(messages: ChatMessage[], signal: AbortSignal) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await getArkClient().chat.completions.create({
        model: getArkModel(),
        messages: [{ role: "system", content: interviewSystemPrompt }, ...messages],
        temperature: 0.7,
        stream: true,
      }, { signal, timeout: upstreamTimeoutMs, maxRetries: 0 })
    } catch (cause) {
      if (signal.aborted || attempt >= maxConnectionRetries || !isArkConnectionError(cause)) {
        throw cause
      }
      await new Promise((resolve) => setTimeout(resolve, retryBaseDelayMs * 2 ** attempt))
    }
  }
}

export async function POST(request: Request) {
  if (!allowPublicAiRequest(request, "ark-chat", 12)) {
    return NextResponse.json({ error: "体验次数有些多，请稍等一分钟再继续。", status: 429 }, { status: 429 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "请求格式不正确，请重试。", status: 400 }, { status: 400 })
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "请求格式不正确，请重试。", status: 400 }, { status: 400 })
  }

  const rawMessages = (body as Record<string, unknown>).messages
  if (!Array.isArray(rawMessages) || rawMessages.length < 1 || rawMessages.length > 60) {
    return NextResponse.json({ error: "请提供完整的对话历史。", status: 400 }, { status: 400 })
  }

  const messages: ChatMessage[] = []
  let totalLength = 0
  for (const item of rawMessages) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return NextResponse.json({ error: "对话内容格式不正确。", status: 400 }, { status: 400 })
    }
    const { role, content } = item as Record<string, unknown>
    if ((role !== "user" && role !== "assistant") || typeof content !== "string" || !content.trim() || content.length > 6000) {
      return NextResponse.json({ error: "对话内容格式不正确。", status: 400 }, { status: 400 })
    }
    totalLength += content.length
    if (totalLength > 30_000) {
      return NextResponse.json({ error: "对话内容过长，请分段讲述。", status: 413 }, { status: 413 })
    }
    messages.push({ role, content })
  }
  if (messages.at(-1)?.role !== "user") {
    return NextResponse.json({ error: "最后一条消息需要是您的讲述。", status: 400 }, { status: 400 })
  }

  const upstream = new AbortController()
  let cancelStream = () => upstream.abort()
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false
      let hasContent = false
      let heartbeat: ReturnType<typeof setInterval> | undefined
      let deadline: ReturnType<typeof setTimeout> | undefined
      const close = (cancelled = false) => {
        if (closed) return
        closed = true
        clearInterval(heartbeat)
        clearTimeout(deadline)
        request.signal.removeEventListener("abort", onDisconnect)
        upstream.abort()
        if (!cancelled) controller.close()
      }
      const onDisconnect = () => close()
      cancelStream = () => close(true)
      const send = (event: StreamEvent) => {
        if (!closed) controller.enqueue(eventFrame(event))
      }
      request.signal.addEventListener("abort", onDisconnect, { once: true })
      if (request.signal.aborted) { close(); return }

      // Flush headers before the model starts thinking; comments are not assistant text.
      controller.enqueue(encoder.encode(": connected\n\n"))
      heartbeat = setInterval(() => {
        if (!closed) controller.enqueue(encoder.encode(": heartbeat\n\n"))
      }, 15_000)
      // Leave time to deliver an explicit error before Vercel's 300-second cutoff.
      deadline = setTimeout(() => {
        send({ type: "error", status: 504, message: "模型思考及输出超过等待时限，请稍后重试。" })
        close()
      }, upstreamTimeoutMs)

      void (async () => {
        try {
          const completion = await createArkStream(messages, upstream.signal)
          for await (const chunk of completion) {
            if (closed) break
            const content = chunk.choices[0]?.delta?.content
            if (typeof content === "string" && content) {
              hasContent = true
              send({ type: "delta", content })
            }
          }
          if (!closed) {
            if (!hasContent) throw new Error("ARK_EMPTY_RESPONSE")
            send({ type: "done" })
          }
        } catch (cause) {
          if (!closed) {
            const details = getArkErrorDetails(cause)
            send({ type: "error", status: details.status, message: details.message })
          }
        } finally {
          close()
        }
      })()
    },
    cancel() { cancelStream() },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  })
}
