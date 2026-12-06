import assert from "node:assert/strict"
import test from "node:test"
import { readChatStream } from "./chat-stream.ts"

const encoder = new TextEncoder()
const frame = (event) => `data: ${JSON.stringify(event)}\n\n`
function responseFor(text, chunkSize = 1) {
  const bytes = encoder.encode(text)
  return new Response(new ReadableStream({
    start(controller) {
      for (let i = 0; i < bytes.length; i += chunkSize) controller.enqueue(bytes.slice(i, i + chunkSize))
      controller.close()
    },
  }), { headers: { "Content-Type": "text/event-stream; charset=utf-8" } })
}

test("increments text across fragmented UTF-8 bytes and ignores heartbeats", async () => {
  const updates = []
  const source = ": connected\n\n" + frame({ type: "delta", content: "你" }) + ": heartbeat\n\n" + frame({ type: "delta", content: "好" }) + frame({ type: "done" })
  assert.equal(await readChatStream(responseFor(source), (text) => updates.push(text)), "你好")
  assert.deepEqual(updates, ["你", "你好"])
})

test("handles CRLF boundaries and multiple data lines", async () => {
  const source = 'data: {"type":"delta",\r\ndata: "content":"你好"}\r\n\r\n' + frame({ type: "done" }).replaceAll("\n", "\r\n")
  assert.equal(await readChatStream(responseFor(source), () => {}), "你好")
})

test("preserves upstream status and errors after partial output", async () => {
  const updates = []
  const source = frame({ type: "delta", content: "部分回复" }) + frame({ type: "error", status: 404, message: "模型未开通" })
  await assert.rejects(readChatStream(responseFor(source, 4096), (text) => updates.push(text)), /模型未开通.*HTTP 404/)
  assert.deepEqual(updates, ["部分回复"])
})

test("rejects an interrupted stream without a completed frame", async () => {
  await assert.rejects(readChatStream(responseFor(frame({ type: "delta", content: "部分" })), () => {}), /连接提前结束/)
})

test("does not treat a heartbeat or an empty response as a model reply", async () => {
  await assert.rejects(readChatStream(responseFor(": heartbeat\n\n" + frame({ type: "done" })), () => {}), /空回复/)
})

test("cancels the reader immediately after a completed frame", async () => {
  let cancelled = false
  const response = new Response(new ReadableStream({
    start(controller) { controller.enqueue(encoder.encode(frame({ type: "delta", content: "你好" }) + frame({ type: "done" }))) },
    cancel() { cancelled = true },
  }), { headers: { "Content-Type": "text/event-stream" } })
  assert.equal(await readChatStream(response, () => {}), "你好")
  assert.equal(cancelled, true)
  assert.equal(response.body.locked, false)
})

test("rejects non-SSE responses", async () => {
  await assert.rejects(readChatStream(new Response("{}", { headers: { "Content-Type": "application/json" } }), () => {}), /未返回 SSE/)
})
