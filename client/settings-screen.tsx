import { type PluginSurfaceProps, useSettings } from "@getpaseo/plugin/client";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { recapSettings } from "../shared/contracts";

export function SettingsScreen({ theme, layout }: PluginSurfaceProps) {
  const settings = useSettings(recapSettings);
  const [prompt, setPrompt] = useState("");
  const [variants, setVariants] = useState("");
  const [model, setModel] = useState("");
  const ready = settings.status === "ready" ? settings : null;
  useEffect(() => {
    if (!ready) return;
    setPrompt(ready.values.prompt);
    setVariants(ready.values.variants.map((v) => `${v.title} | ${v.prompt}`).join("\n"));
    setModel(ready.values.quietModel);
  }, [ready?.revision]);
  const label = { color: theme.colors.foregroundMuted, marginTop: 16, marginBottom: 4 };
  const input = {
    color: theme.colors.foreground,
    borderColor: theme.colors.foregroundMuted,
    borderWidth: 1,
    borderRadius: 6,
    padding: 8,
  };
  if (!ready) return <Text style={{ color: theme.colors.foreground }}>{settings.status}</Text>;
  const save = () =>
    void settings.save(
      {
        prompt: prompt.trim() || ready.values.prompt,
        quietModel: model.trim() || "haiku",
        variants: variants
          .split("\n")
          .map((line) => line.split("|"))
          .filter((parts) => parts.length >= 2)
          .map(([title, ...rest]) => ({ title: title!.trim(), prompt: rest.join("|").trim() })),
      },
      ready.revision,
    );
  return (
    <ScrollView
      style={{ backgroundColor: theme.colors.surface0 }}
      contentContainerStyle={{ padding: layout.compact ? 16 : 24 }}
    >
      <Text style={label}>Recap prompt (one tap)</Text>
      <TextInput style={input} multiline value={prompt} onChangeText={setPrompt} />
      <Text style={label}>Menu variants, one per line: title | prompt</Text>
      <TextInput style={[input, { minHeight: 100 }]} multiline value={variants} onChangeText={setVariants} />
      <Text style={label}>Quiet summary model (claude --model)</Text>
      <TextInput style={input} value={model} onChangeText={setModel} />
      <Pressable accessibilityRole="button" onPress={save} disabled={settings.saving} style={{ marginTop: 16 }}>
        <Text style={{ color: theme.colors.foreground, fontWeight: "600" }}>
          {settings.saving ? "Saving…" : "Save"}
        </Text>
      </Pressable>
      {settings.saveError ? <Text style={label}>{settings.saveError}</Text> : null}
      <View style={{ height: 24 }} />
    </ScrollView>
  );
}
