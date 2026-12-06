import { NextResponse } from "next/server"
import { allowPublicAiRequest, parseModelJson } from "@/lib/ai"
import { completeArkChat, getArkErrorDetails, memoirSystemPrompt } from "@/lib/ark"

export const runtime = "nodejs"

type StoryMessage = { role: "user" | "assistant"; content: string }

export async function POST(request: Request) {
  if (!allowPublicAiRequest(request, "ark-memoir", 4)) {
    return NextResponse.json({ error: "故事整理请求有些多，请稍等一分钟再试。", status: 429 }, { status: 429 })
  }

  try {
    const body: unknown = await request.json()
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json({ error: "请求格式不正确。", status: 400 }, { status: 400 })
    }
    const rawMessages = (body as Record<string, unknown>).messages
    if (!Array.isArray(rawMessages) || rawMessages.length > 60) {
      return NextResponse.json({ error: "对话内容格式不正确。", status: 400 }, { status: 400 })
    }

    const messages: StoryMessage[] = []
    let totalLength = 0
    for (const item of rawMessages) {
      if (!item || typeof item !== "object" || Array.isArray(item)) {
        return NextResponse.json({ error: "对话内容格式不正确。", status: 400 }, { status: 400 })
      }
      const { role, content } = item as Record<string, unknown>
      if ((role !== "user" && role !== "assistant") || typeof content !== "string" || content.length > 6000) {
        return NextResponse.json({ error: "对话内容格式不正确。", status: 400 }, { status: 400 })
      }
      totalLength += content.length
      if (totalLength > 30_000) return NextResponse.json({ error: "对话内容过长，暂时无法整理。", status: 413 }, { status: 413 })
      messages.push({ role, content })
    }
    if (!messages.some((message) => message.role === "user" && message.content.trim())) {
      return NextResponse.json({ error: "还没有可整理的讲述。", status: 400 }, { status: 400 })
    }

    const prompt = `请把整段访谈整理成连贯、有章节结构的人生回忆录，并以严格 JSON 返回。字段：title、summary、content、category、people（字符串数组）、time_reference、uncertain_facts（字符串数组）、emotional_tone（仅描述性参考，不作诊断）、confirmation_required（必须为 true）。正文按访谈中真实出现的主题自然分章，可用“第一章”等小标题；保留讲述者的表达风格和意义建构，适度润色即可。陪伴者的问题不是事实，不能据此添加经历。未明确的信息不要补全，归入 uncertain_facts 或标记“待本人确认”。主题可选：童年记忆、求学岁月、青春往事、工作经历、爱情与婚姻、家庭生活、亲情、友情、人生转折、难忘的人、故乡、兴趣爱好、人生感悟、其他。\n\n完整访谈记录：\n${messages.map((item) => `${item.role === "user" ? "讲述者" : "访谈者"}：${item.content}`).join("\n")}`
    const result = await completeArkChat([
      { role: "system", content: memoirSystemPrompt },
      { role: "user", content: prompt },
    ], true)
    const parsed = parseModelJson(result)
    const title = typeof parsed.title === "string" ? parsed.title.trim().slice(0, 120) : ""
    const summary = typeof parsed.summary === "string" ? parsed.summary.trim().slice(0, 400) : ""
    const content = typeof parsed.content === "string" ? parsed.content.trim().slice(0, 20_000) : ""
    if (!title || !summary || !content) throw new Error("AI_INVALID_STORY")

    return NextResponse.json({
      title,
      summary,
      content,
      category: typeof parsed.category === "string" ? parsed.category.slice(0, 40) : "其他",
      people: Array.isArray(parsed.people) ? parsed.people.filter((item): item is string => typeof item === "string").slice(0, 20) : [],
      time_reference: typeof parsed.time_reference === "string" ? parsed.time_reference.slice(0, 120) : "",
      uncertain_facts: Array.isArray(parsed.uncertain_facts) ? parsed.uncertain_facts.filter((item): item is string => typeof item === "string").slice(0, 20) : [],
      emotional_tone: typeof parsed.emotional_tone === "string" ? parsed.emotional_tone.slice(0, 120) : "",
      confirmation_required: true,
      model: "doubao-seed-2-1-pro-260915",
    })
  } catch (cause) {
    const details = getArkErrorDetails(cause)
    return NextResponse.json({ error: details.message, status: details.status }, { status: details.status })
  }
}
