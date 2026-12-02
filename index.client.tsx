import type { PluginButtonRegistration, PluginClientContext } from "@getpaseo/plugin/client";
import { settingsRpc } from "@getpaseo/plugin";
import { MorePopover } from "./client/more-popover";
import { SettingsScreen } from "./client/settings-screen";
import { DEFAULT_PROMPT, recapSettings } from "./shared/contracts";

type Agent = { id: string; workspaceId?: string | null; status?: string | null };
type Pills = { workspaceId: string; recap: PluginButtonRegistration; more: PluginButtonRegistration };

export default function contribute(client: PluginClientContext) {
  const pills = new Map<string, Pills>();
  const lifetime = new AbortController();
  const settings = settingsRpc(recapSettings.id);

  const sendRecap = async (agentId: string) => {
    // Read on every press so a saved prompt applies without a reload.
    const state = await client.rpc(settings.read, {}).catch(() => null);
    const values = state?.status === "ready" ? (state.values as { prompt?: string }) : null;
    await client.paseo.agents.ref(agentId).send(values?.prompt || DEFAULT_PROMPT);
  };

  const remove = (agentId: string) => {
    const entry = pills.get(agentId);
    entry?.recap.remove();
    entry?.more.remove();
    pills.delete(agentId);
  };

  const register = (agent: Agent) => {
    if (lifetime.signal.aborted || !agent.workspaceId) return;
    // A busy agent would get the recap mid-turn; the quiet summary in "More" works instead.
    const busy = agent.status === "running";
    const existing = pills.get(agent.id);
    if (existing && existing.workspaceId === agent.workspaceId) {
      existing.recap.update({ disabled: busy });
      return;
    }
    // Upserts repeat on every status change; re-create only when the workspace moved.
    remove(agent.id);
    const agentId = agent.id;
    pills.set(agentId, {
      workspaceId: agent.workspaceId,
      recap: client.addComposerPill({
        id: "recap",
        workspaceId: agent.workspaceId,
        agentId,
        button: {
          title: "Ask for a TL;DR recap and next steps",
          label: "Recap",
          icon: "ListChecks",
          disabled: busy,
          behavior: { kind: "action", onPress: () => sendRecap(agentId) },
        },
      }),
      more: client.addComposerPill({
        id: "recap-more",
        workspaceId: agent.workspaceId,
        agentId,
        button: {
          title: "More recaps: variants and a quiet summary",
          label: "More",
          icon: "ChevronDown",
          behavior: { kind: "popover", Content: MorePopover },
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
