import assert from "node:assert/strict";
import { test } from "node:test";
import { firstObject, fromChat, spentForToday, toChat } from "../functions/_shared/cloudflare.ts";

test("a photo goes as a data URL with the schema, and thinking is off", () => {
  const b = toChat({ system: "Look", schema: { type: "object" }, turns: [{ role: "user", text: "Read", images: [{ mime: "image/webp", data: "AAAA" }] }] }, "m");
  assert.equal(b.messages[1].content[0].image_url.url, "data:image/webp;base64,AAAA");
  assert.equal(b.messages[1].content[1].text, "Read");
  assert.deepEqual(b.response_format.json_schema.schema, { type: "object" });
  assert.match(b.messages[0].content, /"type":"object"/);
  assert.equal(b.chat_template_kwargs.enable_thinking, false);
});
test("a tool call and its result keep the same id", () => {
  const b = toChat({ system: "Drapa", tools: [{ name: "get_profile", description: "x", parameters: {} }], turns: [
    { role: "user", text: "Hi" }, { role: "assistant", toolCalls: [{ id: "c1", name: "get_profile", args: { a: 1 } }] }, { role: "tool", results: [{ id: "c1", name: "get_profile", output: { ok: true } }] }] }, "m");
  assert.equal(b.tools[0].function.name, "get_profile");
  assert.equal(b.messages[2].tool_calls[0].function.arguments, '{"a":1}');
  assert.deepEqual(b.messages[3], { role: "tool", tool_call_id: "c1", content: '{"ok":true}' });
  assert.equal(b.response_format, undefined);
});
test("answers are read with or without a code fence, and tool arguments as text or object", () => {
  const say = (message) => ({ choices: [{ message }], usage: { prompt_tokens: 7, completion_tokens: 3 } });
  assert.deepEqual(JSON.parse(fromChat(say({ content: '```json\n{"items":[]}\n```' }), "m", true).text), { items: [] });
  const r = fromChat(say({ content: null, tool_calls: [{ id: "a", function: { name: "t", arguments: '{"x":1}' } }, { id: "b", function: { name: "t", arguments: { x: 2 } } }] }), "m", false);
  assert.deepEqual(r.toolCalls.map((c) => c.args), [{ x: 1 }, { x: 2 }]);
  assert.equal(r.text, ""); assert.equal(r.inputTokens, 7);
});
test("two calls run together give the first", () => {
  assert.deepEqual(firstObject('{"name":"a } b","x":{"y":1}}{"occasion":"wedding"}'), { name: "a } b", x: { y: 1 } });
  assert.deepEqual(firstObject('{"q":"say \\"hi\\""}'), { q: 'say "hi"' });
  assert.deepEqual(firstObject(""), {});
  assert.throws(() => firstObject('{"a":'));
});
test("a spent free allowance is told apart from a busy service", () => {
  assert.ok(spentForToday('{"errors":[{"code":3036,"message":"You have used up your daily free allocation of 10,000 neurons."}]}'));
  assert.ok(!spentForToday('{"errors":[{"code":3040,"message":"Capacity temporarily exceeded"}]}'));
});
