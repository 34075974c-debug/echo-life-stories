import { NextResponse } from "next/server"
import { allowPublicAiRequest, parseModelJson } from "@/lib/ai"
import { completeArkChat, getArkErrorDetails, memoirSystemPrompt } from "@/lib/ark"

export const runtime = "nodejs"

export async function POST(request: Request) {
  if (!allowPublicAiRequest(request, "ark-rewrite", 6)) {
    return NextResponse.json({ error: "文字调整请求有些多，请稍等一分钟再试。", status: 429 }, { status: 429 })
  }

  try {
    const body: unknown = await request.json()
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "请求格式不正确。", status: 400 }, { status: 400 })
    }
    const { title, content, request: rewriteRequest } = body as Record<string, unknown>
    if (typeof title !== "string" || typeof content !== "string" || typeof rewriteRequest !== "string" || title.length > 120 || content.length > 20_000 || !rewriteRequest.trim() || rewriteRequest.length > 2_000) {
      return NextResponse.json({ error: "请检查故事内容和修改要求。", status: 400 }, { status: 400 })
    }

    const prompt = `根据讲述者的修改要求，整理现有故事。只允许改写表达，不得补充事实、人物、时间或情绪。若要求无法在不添加事实的前提下完成，保留原文。输出严格 JSON：{"title":"...","content":"..."}。\n修改要求：${rewriteRequest}\n标题：${title}\n正文：${content}`
    const result = await completeArkChat([
      { role: "system", content: memoirSystemPrompt },
      { role: "user", content: prompt },
    ], true)
    const parsed = parseModelJson(result)
    if (typeof parsed.title !== "string" || typeof parsed.content !== "string") throw new Error("AI_INVALID_STORY")

    return NextResponse.json({
      title: parsed.title.trim().slice(0, 120) || title,
      content: parsed.content.trim().slice(0, 20_000) || content,
      model: "doubao-seed-2-1-pro-260915",
    })
  } catch (cause) {
    const details = getArkErrorDetails(cause)
    return NextResponse.json({ error: details.message, status: details.status }, { status: details.status })
  }
}
