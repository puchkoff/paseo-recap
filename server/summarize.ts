import type { PluginHandlerContext } from "@getpaseo/plugin/server";
import { spawnProcess } from "@getpaseo/plugin/server";

const MAX_CHARS = 60_000;

function transcript(entries: readonly { item: unknown }[]): string {
  const lines: string[] = [];
  for (const { item } of entries) {
    const it = item as { type?: string; text?: string };
    if ((it.type === "user_message" || it.type === "assistant_message") && it.text) {
      lines.push(`${it.type === "user_message" ? "USER" : "AGENT"}: ${it.text}`);
    }
  }
  // Keep the first message (the session's goal) and the newest tail.
  const first = lines[0] ?? "";
  let tail = lines.slice(1).join("\n\n");
  if (tail.length > MAX_CHARS) tail = tail.slice(-MAX_CHARS);
  return `${first}\n\n${tail}`.trim();
}

function runClaude(model: string, input: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawnProcess("claude", ["-p", "--model", model], { stdio: "pipe" });
    let out = "";
    let err = "";
    const timer = setTimeout(() => child.kill("SIGTERM"), 120_000);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", reject);
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(out.trim());
      else reject(new Error(`claude exited ${code}: ${err.slice(-500)}`));
    });
    child.stdin.end(input);
  });
}

export async function quietSummary(
  agentId: string,
  model: string,
  instruction: string,
  { paseo }: PluginHandlerContext,
): Promise<string> {
  const page = await paseo.agents.ref(agentId).timeline.refetch({ direction: "tail", limit: 400 });
  const text = transcript(page.entries);
  if (!text) return "Nothing in this chat yet.";
  return runClaude(
    model,
    `Below is a chat between a user and a coding agent. Answer the user's question about it in Markdown, short.\n\nQuestion: ${instruction}\n\n--- CHAT ---\n${text}`,
  );
}
