import type { PluginButtonRegistration, PluginClientContext } from "@getpaseo/plugin/client";
import { RecapPopover } from "./client/recap-popover";
import { SettingsScreen } from "./client/settings-screen";

type Agent = { id: string; workspaceId?: string | null };
type Pill = { workspaceId: string; pill: PluginButtonRegistration };

export default function contribute(client: PluginClientContext) {
  const pills = new Map<string, Pill>();
  const lifetime = new AbortController();

  const remove = (agentId: string) => {
    pills.get(agentId)?.pill.remove();
    pills.delete(agentId);
  };

  const register = (agent: Agent) => {
    if (lifetime.signal.aborted || !agent.workspaceId) return;
    // Upserts repeat on every status change; re-create only when the workspace moved.
    if (pills.get(agent.id)?.workspaceId === agent.workspaceId) return;
    remove(agent.id);
    pills.set(agent.id, {
      workspaceId: agent.workspaceId,
      pill: client.addComposerPill({
        id: "recap",
        workspaceId: agent.workspaceId,
        agentId: agent.id,
        button: {
          title: "Recap prompts and a quiet summary",
          label: "Recap",
          icon: "ListChecks",
          behavior: { kind: "popover", Content: RecapPopover },
        },
      }),
    });
  };

  const removeAll = () => {
    for (const id of [...pills.keys()]) remove(id);
  };

  const removeSettings = client.addSettingsScreen({
    id: "settings",
    title: "Recap",
    icon: "ListChecks",
    Component: SettingsScreen,
  });

  void client.paseo.agents
    .list({ subscribe: {}, signal: lifetime.signal })
    .then(({ subscription }) => {
      subscription.subscribe({
        snapshot: ({ entries }) => {
          removeAll();
          for (const { agent } of entries) register(agent);
        },
        update: (message) => {
          if (message.type !== "agent_update") return;
          const update = message.payload;
          if (update.kind === "upsert") return register(update.agent);
          remove(update.agentId);
        },
      });
      return undefined;
    })
    .catch((error) => {
      if (!lifetime.signal.aborted) console.error("[paseo-recap] agent observation failed", error);
    });

  return () => {
    lifetime.abort();
    removeAll();
    removeSettings();
  };
}
