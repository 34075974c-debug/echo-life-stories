import { NextResponse } from "next/server"

export const runtime = "nodejs"

export async function POST(request: Request) {
  const apiKey = process.env.STT_API_KEY ?? process.env.AI_API_KEY
  const baseUrl = process.env.STT_API_BASE_URL ?? process.env.AI_API_BASE_URL
  const model = process.env.STT_MODEL
  if (!apiKey || !baseUrl || !model) {
    return NextResponse.json({ error: "语音转文字服务尚未配置。录音已完成，您可以改用文字输入；不会显示虚假的识别结果。" }, { status: 501 })
  }

  try {
    const incoming = await request.formData()
    const file = incoming.get("audio")
    if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "请先录制一段声音。" }, { status: 400 })
    if (file.size > 25 * 1024 * 1024) return NextResponse.json({ error: "录音文件不能超过 25 MB。" }, { status: 413 })
    if (!file.type.startsWith("audio/")) return NextResponse.json({ error: "暂不支持该录音格式。" }, { status: 415 })

    const body = new FormData()
    body.set("file", file, file.name || "recording.webm")
    body.set("model", model)
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/audio/transcriptions`, {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}` },
      body,
      signal: AbortSignal.timeout(60_000),
    })
    if (!response.ok) return NextResponse.json({ error: "语音转文字服务暂时不可用，请改用文字输入。" }, { status: 502 })
    const result = await response.json()
    if (typeof result.text !== "string" || !result.text.trim()) return NextResponse.json({ error: "服务没有返回可用文字，请改用文字输入。" }, { status: 502 })
    return NextResponse.json({ text: result.text.trim(), demo: false })
  } catch {
    return NextResponse.json({ error: "无法处理录音，请稍后重试或改用文字输入。" }, { status: 502 })
  }
}
