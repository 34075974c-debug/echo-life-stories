const publicAiWindows = new Map<string, { count: number; resetAt: number }>()

export function allowPublicAiRequest(request: Request, scope: string, limit: number, windowMs = 60_000) {
  const now = Date.now()
  const address = request.headers.get("x-real-ip")?.trim() || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"
  const key = `${scope}:${address}`
  const current = publicAiWindows.get(key)

  if (current && current.resetAt > now) {
    if (current.count >= limit) return false
    current.count += 1
    return true
  }

  if (publicAiWindows.size >= 5000) {
    for (const [entryKey, entry] of publicAiWindows) {
      if (entry.resetAt <= now) publicAiWindows.delete(entryKey)
    }
    if (publicAiWindows.size >= 5000) return false
  }

  publicAiWindows.set(key, { count: 1, resetAt: now + windowMs })
  return true
}

export function parseModelJson(response: string) {
  const normalized = response.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "")
  const parsed: unknown = JSON.parse(normalized)
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("AI_INVALID_JSON")
  return parsed as Record<string, unknown>
}
