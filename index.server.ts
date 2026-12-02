import type { PluginServerContext } from "@getpaseo/plugin/server";
import { quietSummary } from "./server/summarize";
import { quietSummaryRpc, recapSettings } from "./shared/contracts";

export default function contribute(server: PluginServerContext) {
  const settings = server.registerSettings(recapSettings);
  server.handle(quietSummaryRpc, async ({ agentId }, context) => {
    const state = await settings.read();
    const values = state.status === "ready" ? state.values : recapSettings.schema.parse({});
    return { summary: await quietSummary(agentId, values.quietModel, values.prompt, context) };
  });
  return () => {};
}
