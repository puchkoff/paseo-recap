import { defineRpc, defineSettings } from "@getpaseo/plugin";
import { z } from "zod";

export const DEFAULT_PROMPT =
  "status? what's next? tldr. also remind me in one line what my first prompt in this session was.";

const variant = z.object({ title: z.string(), prompt: z.string() });

export const recapSettings = defineSettings({
  id: "recap",
  scope: "host",
  version: 1,
  schema: z.object({
    prompt: z.string().default(DEFAULT_PROMPT),
    variants: z.array(variant).default([
      { title: "First prompt?", prompt: "remind me in one line what my first prompt in this session was." },
      { title: "Blocked on me?", prompt: "what, if anything, is blocked on me? one line each." },
      { title: "PRs and commits", prompt: "list the PRs and commits made in this session, one line each." },
    ]),
    // Model for the quiet summary, passed to `claude -p --model`.
    quietModel: z.string().default("haiku"),
  }),
});

export const quietSummaryRpc = defineRpc({
  name: "recap.quiet-summary",
  input: z.object({ agentId: z.string() }),
  output: z.object({ summary: z.string() }),
});
