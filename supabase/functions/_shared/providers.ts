// Provider-independent model access. Add a provider by implementing Provider and listing it in PROVIDERS.
import { fromChat, spentForToday, toChat } from "./cloudflare.ts";
import { HttpError } from "./core.ts";

export interface ToolCall { id: string; name: string; args: Record<string, unknown>; signature?: string }
export interface Turn {
  role: "user" | "assistant" | "tool";
  text?: string;
  images?: { mime: string; data: string }[];
  toolCalls?: ToolCall[];
  results?: { id: string; name: string; output: unknown }[];
}
export interface Tool { name: string; description: string; parameters: Record<string, unknown> }
export interface Request_ { system: string; turns: Turn[]; schema?: Record<string, unknown>; tools?: Tool[] }
export interface Reply { text: string; toolCalls: ToolCall[]; provider: string; model: string; inputTokens: number; outputTokens: number }
interface Provider { name: string; key: () => string | undefined; generate: (r: Request_, key: string) => Promise<Reply> }

async function post(url: string, headers: Record<string, string>, payload: unknown) {
  const res = await fetch(url, {
    method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: JSON.stringify(payload), signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) {
    const detail = (await res.text()).slice(0, 1500);
    console.error("provider", res.status, detail); // the provider's own reason, such as a spent quota. It never contains the key
    // An allowance of zero never recovers by waiting, so do not tell people to try again in a minute.
    if (res.status === 429 && /"quota_limit_value":\s*"0"|limit: 0\b/.test(detail)) throw new HttpError(503, "NO_QUOTA", "The AI service is not ready yet. You can carry on without it.");
    if (res.status === 429 && spentForToday(detail)) throw new HttpError(429, "DAILY_FREE_LIMIT", "The free AI allowance for today is used up. It comes back at midnight UTC. Everything else still works.");
    if (res.status === 429) throw new HttpError(429, "PROVIDER_BUSY", "The AI service is busy. Please try again in a minute.");
    throw new Error(`Provider returned ${res.status}: ${detail}`);
  }
  return await res.json();
}

const gemini: Provider = {
  name: "gemini",
  key: () => Deno.env.get("GEMINI_API_KEY"),
  async generate(r, key) {
    const model = Deno.env.get("GEMINI_MODEL") ?? "gemini-3.8-flash";
    const contents = r.turns.map((t) => t.role === "tool"
      ? { role: "user", parts: t.results!.map((x) => ({ functionResponse: { id: x.id, name: x.name, response: { result: x.output } } })) }
      : {
        role: t.role === "assistant" ? "model" : "user",
        parts: [
          ...(t.images ?? []).map((i) => ({ inlineData: { mimeType: i.mime, data: i.data } })),
          ...(t.text ? [{ text: t.text }] : []),
          ...(t.toolCalls ?? []).map((c) => ({ functionCall: { id: c.id, name: c.name, args: c.args }, ...(c.signature ? { thoughtSignature: c.signature } : {}) })),
        ],
      });
    const d = await post(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, { "x-goog-api-key": key }, {
      systemInstruction: { parts: [{ text: r.system }] }, contents,
      ...(r.tools ? { tools: [{ functionDeclarations: r.tools }] } : {}),
      ...(r.schema ? { generationConfig: { responseFormat: { text: { mimeType: "APPLICATION_JSON", schema: r.schema } } } } : {}),
    });
    const parts = d.candidates?.[0]?.content?.parts ?? [];
    if (!parts.length) throw new HttpError(422, "NO_ANSWER", "The AI could not work with that. Try a different photo or wording.");
    return {
      text: parts.filter((p: any) => p.text && !p.thought).map((p: any) => p.text).join(""),
      toolCalls: parts.filter((p: any) => p.functionCall).map((p: any) => ({
        id: p.functionCall.id ?? crypto.randomUUID(), name: p.functionCall.name, args: p.functionCall.args ?? {}, signature: p.thoughtSignature,
      })),
      provider: "gemini", model, inputTokens: d.usageMetadata?.promptTokenCount ?? 0,
      outputTokens: (d.usageMetadata?.candidatesTokenCount ?? 0) + (d.usageMetadata?.thoughtsTokenCount ?? 0),
    };
  },
};

const openai: Provider = {
  name: "openai",
  key: () => Deno.env.get("OPENAI_API_KEY"),
  async generate(r, key) {
    const model = Deno.env.get("OPENAI_MODEL") ?? "gpt-6-luna";
    const base = Deno.env.get("OPENAI_BASE_URL") ?? "https://api.openai.com/v1";
    const input = r.turns.flatMap((t): unknown[] => t.role === "tool"
      ? t.results!.map((x) => ({ type: "function_call_output", call_id: x.id, output: JSON.stringify(x.output) }))
      : [
        ...(t.text || t.images?.length
          ? [{
            role: t.role,
            content: t.role === "assistant" ? t.text : [
              ...(t.images ?? []).map((i) => ({ type: "input_image", image_url: `data:${i.mime};base64,${i.data}` })),
              ...(t.text ? [{ type: "input_text", text: t.text }] : []),
            ],
          }]
          : []),
        ...(t.toolCalls ?? []).map((c) => ({ type: "function_call", call_id: c.id, name: c.name, arguments: JSON.stringify(c.args) })),
      ]);
    const d = await post(`${base}/responses`, { Authorization: `Bearer ${key}` }, {
      model, instructions: r.system, input, store: false,
      ...(r.tools ? { tools: r.tools.map((t) => ({ type: "function", ...t, strict: false })) } : {}),
      ...(r.schema ? { text: { format: { type: "json_schema", name: "result", schema: r.schema, strict: false } } } : {}),
    });
    const out = d.output ?? [];
    return {
      text: out.filter((o: any) => o.type === "message").flatMap((o: any) => o.content).filter((c: any) => c.type === "output_text").map((c: any) => c.text).join(""),
      toolCalls: out.filter((o: any) => o.type === "function_call").map((o: any) => ({ id: o.call_id, name: o.name, args: JSON.parse(o.arguments || "{}") })),
      provider: "openai", model, inputTokens: d.usage?.input_tokens ?? 0, outputTokens: d.usage?.output_tokens ?? 0,
    };
  },
};

// Free: 10,000 neurons a day for the whole account, after which calls fail and nothing is charged.
// Cloudflare does not train on this content: https://developers.cloudflare.com/workers-ai/platform/data-usage/
const cloudflare: Provider = {
  name: "cloudflare",
  key: () => Deno.env.get("CLOUDFLARE_ACCOUNT_ID") ? Deno.env.get("CLOUDFLARE_API_TOKEN") : undefined,
  async generate(r, key) {
    const model = Deno.env.get("CLOUDFLARE_MODEL") ?? "@cf/google/gemma-4-26b-a4b-it";
    const account = Deno.env.get("CLOUDFLARE_ACCOUNT_ID")!.trim();
    const token = key.trim(), headers = { Authorization: `Bearer ${token}` };
    const d = await post(`https://api.cloudflare.com/client/v4/accounts/${account}/ai/v1/chat/completions`, headers, toChat(r, model)).catch(async (e) => {
      // A refused key is a set-up mistake. Log what is wrong with it, never the value.
      if (/returned 40[0134]/.test(String(e))) {
        const valid = (path: string) => fetch(`https://api.cloudflare.com/client/v4/${path}/tokens/verify`, { headers, signal: AbortSignal.timeout(10_000) }).then((x) => x.status, () => "no answer");
        console.error("cloudflare set-up", JSON.stringify({
          accountIdLooksRight: /^[0-9a-f]{32}$/.test(account), accountIdLength: account.length, tokenLength: token.length, tokenLooksLikeAnAccountId: /^[0-9a-f]{32}$/.test(token),
          tokenHasOddCharacters: /[^A-Za-z0-9_-]/.test(token), userTokenCheck: await valid("user"), accountTokenCheck: await valid(`accounts/${account}`),
        }));
      }
      throw e;
    });
    const reply = fromChat(d, model, !!r.schema);
    if (!reply.text && !reply.toolCalls.length) throw new HttpError(422, "NO_ANSWER", "The AI could not work with that. Try a different photo or wording.");
    return reply;
  },
};

const PROVIDERS = [cloudflare, openai, gemini];
// Photos only go to services named here, in this order. Gemini has to be named on purpose,
// because Google may use what is sent with a free key to improve its products.
const active = () => (Deno.env.get("AI_PROVIDER") || "cloudflare,openai").split(",")
  .map((n) => PROVIDERS.find((p) => p.name === n.trim())).filter((p): p is Provider => !!p?.key());
export const configured = () => active().map((p) => p.name);

/** Tries each configured provider in order; a rate limit or outage falls through to the next one. */
export async function generate(r: Request_): Promise<Reply> {
  const list = active();
  if (!list.length) throw new HttpError(503, "NOT_CONFIGURED", "The AI service has not been set up yet.");
  let last: unknown;
  for (const p of list) {
    try { return await p.generate(r, p.key()!); } catch (e) { last = e; console.error(p.name, e); }
  }
  throw last;
}
/** Cost is only recorded when the operator has entered their provider's prices. */
export const cost = (r: Reply) => {
  const i = Number(Deno.env.get("AI_PRICE_INPUT_PER_M")), o = Number(Deno.env.get("AI_PRICE_OUTPUT_PER_M"));
  return i && o ? (r.inputTokens * i + r.outputTokens * o) / 1e6 : null;
};
