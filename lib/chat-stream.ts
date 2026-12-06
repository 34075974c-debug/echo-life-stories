export async function readChatStream(response: Response, onDelta: (reply: string) => void): Promise<string> {
  if (!response.body) throw new Error("浏览器无法读取流式回复，请重试。")
  if (!response.headers.get("content-type")?.includes("text/event-stream")) {
    await response.body.cancel()
    throw new Error("服务端未返回 SSE 流，请刷新页面后重试。")
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let pending = ""
  let reply = ""
  let completed = false
  const consumeFrame = (frame: string) => {
    const data = frame.split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).replace(/^ /, ""))
      .join("\n")
    if (!data) return
    const event = JSON.parse(data) as { type: string; content?: string; status?: number; message?: string }
    if (event.type === "delta" && typeof event.content === "string") {
      reply += event.content
      onDelta(reply)
    } else if (event.type === "error") {
      throw new Error(`${event.message || "流式回复中断。"}（HTTP ${event.status ?? "未知"}）`)
    } else if (event.type === "done") completed = true
  }

  try {
    while (!completed) {
      const { value, done } = await reader.read()
      pending += decoder.decode(value, { stream: !done })
      let boundary: RegExpExecArray | null
      while ((boundary = /\r?\n\r?\n/.exec(pending))) {
        const frame = pending.slice(0, boundary.index)
        pending = pending.slice(boundary.index + boundary[0].length)
        consumeFrame(frame)
        if (completed) break
      }
      if (done) break
    }
    if (!completed) throw new Error("回复连接提前结束，请检查网络后重试。")
    if (!reply.trim()) throw new Error("火山方舟返回了空回复，请稍后重试。")
    return reply
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}
