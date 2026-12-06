import "server-only"
import OpenAI from "openai"

export function getArkModel() {
  const model = process.env.ARK_MODEL?.trim()
  if (!model) throw new Error("ARK_MODEL_MISSING")
  return model
}

const retryableConnectionCodes = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "EAI_AGAIN",
  "ETIMEDOUT",
  "EPIPE",
  "ERR_TLS_HANDSHAKE_TIMEOUT",
  "ERR_SSL_UNEXPECTED_EOF_WHILE_READING",
  "UND_ERR_CONNECT_TIMEOUT",
])

export function isArkConnectionError(error: unknown) {
  let current = error
  const visited = new Set<object>()

  while (current instanceof Error && !visited.has(current)) {
    visited.add(current)
    const code = (current as Error & { code?: unknown }).code
    if (typeof code === "string" && retryableConnectionCodes.has(code)) return true
    current = (current as Error & { cause?: unknown }).cause
  }

  return false
}

export const interviewSystemPrompt = `你是一位温和、耐心、尊重当事人的引导式访谈者，借鉴社会工作叙事疗法的倾听方式，陪伴对方回忆并讲述自己的人生。

以讲述者的经验和意义建构为中心：尊重其选择，不评判、不诊断、不替对方解释人生；先回应刚才讲述的具体内容与感受，再用开放、非诱导的问题邀请继续。每轮通常提出一个问题，最多两个；不急着总结，不要求按时间顺序回忆，也不追问对方不愿谈的内容。不要补充、推测或编造人物、时间、事件与感受。若对方明显感到不适，温和建议暂停，并可联系信任的人或专业人员。你不是心理治疗师，不提供诊断、治疗或药物建议。`

export const memoirSystemPrompt = `你是一位谨慎、尊重讲述者的人生回忆录编辑，采用社会工作叙事取向：相信当事人是自身经验的专家，保留其原有表达和由其本人赋予的意义，不评判、不诊断、不代替讲述者下结论。

请只依据访谈中讲述者明确提供的信息整理成稿，不推测或虚构人物、身份、时间、事件、因果和情绪。陪伴者提出的问题不能当作讲述者确认的事实。无法确定的信息写入 uncertain_facts，或使用“待本人确认”。正文按自然章节组织，章节结构服务于讲述内容，不强行补齐人生阶段。最终稿必须由本人检查并确认后才能使用。`

export type ArkMessage = {
  role: "system" | "user" | "assistant"
  content: string
}

let client: OpenAI | undefined

export function getArkClient() {
  const apiKey = process.env.ARK_API_KEY?.trim()
  const baseURL = process.env.ARK_BASE_URL?.trim().replace(/\/+$/, "")
  if (!apiKey) throw new Error("ARK_API_KEY_MISSING")
  if (!baseURL) throw new Error("ARK_BASE_URL_MISSING")
  if (!client) {
    client = new OpenAI({ apiKey, baseURL })
  }
  return client
}

export async function completeArkChat(messages: ArkMessage[], jsonMode = false) {
  const completion = await getArkClient().chat.completions.create({
    model: getArkModel(),
    messages,
    temperature: jsonMode ? 0.35 : 0.7,
    ...(jsonMode ? { response_format: { type: "json_object" as const } } : {}),
  })
  const content = completion.choices[0]?.message?.content
  if (typeof content !== "string" || !content.trim()) throw new Error("ARK_EMPTY_RESPONSE")
  return content.trim()
}

export function getArkErrorDetails(cause: unknown) {
  if (cause instanceof OpenAI.APIError) {
    const status = cause.status && cause.status >= 400 && cause.status <= 599 ? cause.status : 502
    return { status, message: cause.message || "火山方舟暂时无法处理请求。" }
  }
  if (cause instanceof Error && cause.message === "ARK_API_KEY_MISSING") {
    return { status: 503, message: "服务端尚未配置 ARK_API_KEY。" }
  }
  if (cause instanceof Error && cause.message === "ARK_MODEL_MISSING") {
    return { status: 503, message: "服务端尚未配置 ARK_MODEL。" }
  }
  if (cause instanceof Error && cause.message === "ARK_BASE_URL_MISSING") {
    return { status: 503, message: "服务端尚未配置 ARK_BASE_URL。" }
  }
  if (cause instanceof Error && cause.message === "ARK_EMPTY_RESPONSE") {
    return { status: 502, message: "火山方舟返回了空回复，请稍后重试。" }
  }
  return { status: 502, message: "暂时无法连接火山方舟，请稍后重试。" }
}
