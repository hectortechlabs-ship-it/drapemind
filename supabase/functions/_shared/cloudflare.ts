// The wire format of Cloudflare Workers AI's chat endpoint. No imports that run, so it can be tested without a server.
// https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/
import type { Reply, Request_ } from "./providers.ts";

export function toChat(r: Request_, model: string) {
  const messages: unknown[] = [{
    role: "system",
    // Matching the schema is best effort on this service, so the model is also told about it in words.
    content: r.schema ? `${r.system}\nAnswer with one JSON object and nothing else. It must match this JSON Schema:\n${JSON.stringify(r.schema)}` : r.system,
  }];
  for (const t of r.turns) {
    if (t.role === "tool") for (const x of t.results ?? []) messages.push({ role: "tool", tool_call_id: x.id, content: JSON.stringify(x.output ?? null) });
    else if (t.role === "assistant") messages.push({
      role: "assistant", content: t.text ?? "",
      ...(t.toolCalls?.length ? { tool_calls: t.toolCalls.map((c) => ({ id: c.id, type: "function", function: { name: c.name, arguments: JSON.stringify(c.args) } })) } : {}),
    });
    else messages.push({
      role: "user",
      content: t.images?.length
        ? [...t.images.map((i) => ({ type: "image_url", image_url: { url: `data:${i.mime};base64,${i.data}` } })), ...(t.text ? [{ type: "text", text: t.text }] : [])]
        : t.text ?? "",
    });
  }
  return {
    model, messages, max_completion_tokens: 4096,
    // Thinking is on by default and would spend several times more of the daily allowance.
    chat_template_kwargs: { enable_thinking: false },
    ...(r.tools ? { tools: r.tools.map((t) => ({ type: "function", function: t })), parallel_tool_calls: false } : {}),
    ...(r.schema ? { temperature: 0.2, response_format: { type: "json_schema", json_schema: { name: "result", schema: r.schema } } } : {}),
  };
}

/** The model sometimes runs two calls together, as in {"a":1}{"b":2}. The first is used, and it can ask again for the rest. */
export function firstObject(s: string): Record<string, unknown> {
  let depth = 0, quoted = false;
  for (let i = 0; i < s.length; i++) {
    if (quoted) { if (s[i] === "\\") i++; else if (s[i] === '"') quoted = false; }
    else if (s[i] === '"') quoted = true;
    else if (s[i] === "{") depth++;
    else if (s[i] === "}" && --depth === 0) return JSON.parse(s.slice(0, i + 1));
  }
  return JSON.parse(s || "{}");
}

// deno-lint-ignore no-explicit-any
export function fromChat(d: any, model: string, wantsJson: boolean): Reply {
  const m = d.choices?.[0]?.message ?? {};
  let text = typeof m.content === "string" ? m.content : m.content ? JSON.stringify(m.content) : "";
  if (wantsJson) text = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1); // drops a code fence or a stray sentence
  return {
    text,
    // deno-lint-ignore no-explicit-any
    toolCalls: (m.tool_calls ?? []).map((c: any) => ({
      id: c.id ?? crypto.randomUUID(), name: c.function.name,
      args: typeof c.function.arguments === "string" ? firstObject(c.function.arguments) : c.function.arguments ?? {},
    })),
    provider: "cloudflare", model, inputTokens: d.usage?.prompt_tokens ?? 0, outputTokens: d.usage?.completion_tokens ?? 0,
  };
}

/** Error 3036: the account's free allocation is spent. It comes back at 00:00 UTC, and the Free plan cannot be charged for more. */
export const spentForToday = (detail: string) => /\b3036\b|daily free allocation/i.test(detail);
