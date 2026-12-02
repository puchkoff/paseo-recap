import {
  type PluginButtonContentProps,
  useAgent,
  usePaseo,
  useRpc,
  useSettings,
} from "@getpaseo/plugin/client";
import { useMutation } from "@tanstack/react-query";
import { Pressable, ScrollView, Text, View } from "react-native";
import { DEFAULT_PROMPT, quietSummaryRpc, recapSettings } from "../shared/contracts";

export function RecapPopover(props: PluginButtonContentProps) {
  const { theme, close } = props;
  const agentId = props.context === "agent" ? props.agentId : null;
  const paseo = usePaseo();
  const settings = useSettings(recapSettings);
  const summarize = useMutation({ mutationFn: useRpc(quietSummaryRpc) });
  // A prompt sent mid-turn would land inside the agent's work; the quiet summary still runs.
  const busy = useAgent(agentId ?? "", (agent) => agent?.status === "running");
  if (!agentId) return null;
  const row = { paddingVertical: 8, paddingHorizontal: 12 };
  const text = { color: theme.colors.foreground };
  const muted = { color: theme.colors.foregroundMuted, fontSize: 12 };
  const values = settings.status === "ready" ? settings.values : null;
  const prompts = [
    { title: "Recap", prompt: values?.prompt || DEFAULT_PROMPT },
    ...(values?.variants ?? []),
  ];
  return (
    <View style={{ minWidth: 260, maxWidth: 420, backgroundColor: theme.colors.surface0 }}>
      {busy ? <Text style={[row, muted]}>The agent is working; prompts are off until it stops.</Text> : null}
      {prompts.map((v) => (
        <Pressable
          key={v.title}
          accessibilityRole="button"
          disabled={busy}
          style={[row, busy ? { opacity: 0.4 } : null]}
          onPress={() => {
            void paseo.agents.ref(agentId).send(v.prompt);
            close();
          }}
        >
          <Text style={text}>{v.title}</Text>
        </Pressable>
      ))}
      <Pressable
        accessibilityRole="button"
        style={row}
        disabled={summarize.isPending}
        onPress={() => summarize.mutate({ agentId })}
      >
        <Text style={text}>{summarize.isPending ? "Summarizing…" : "Quiet summary"}</Text>
        <Text style={muted}>Summarized outside the chat; the agent is not interrupted.</Text>
      </Pressable>
      {summarize.error ? (
        <Text style={[row, { color: theme.colors.foregroundMuted }]}>{String(summarize.error)}</Text>
      ) : null}
      {summarize.data ? (
        <ScrollView style={{ maxHeight: 360 }} contentContainerStyle={row}>
          <Text selectable style={text}>
            {summarize.data.summary}
          </Text>
        </ScrollView>
      ) : null}
    </View>
  );
}
