import { useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from "react-native";
import { router } from "expo-router";
import { useDraftExtractionStore } from "../src/state/draftExtractionStore";
import { useSaveRecipe } from "../src/hooks/useSaveRecipe";

/**
 * Editable review step between extraction and save. Every extraction tier
 * (JSON-LD, WebView heuristic, proxy) is best-effort, so this screen is the
 * safety net: the user can fix a missed ingredient or a mangled step before
 * anything is written to SQLite.
 */
export default function ReviewScreen() {
  const draft = useDraftExtractionStore((state) => state.draft);
  const setDraft = useDraftExtractionStore((state) => state.setDraft);
  const saveRecipe = useSaveRecipe();

  const [title, setTitle] = useState(draft?.title ?? "");
  const [ingredientsText, setIngredientsText] = useState(draft?.ingredients.join("\n") ?? "");
  const [stepsText, setStepsText] = useState(draft?.steps.join("\n") ?? "");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!draft) router.back();
  }, [draft]);

  if (!draft) return null;

  async function handleSave() {
    setSaving(true);
    const id = await saveRecipe({
      ...draft!,
      title: title.trim(),
      ingredients: splitLines(ingredientsText),
      steps: splitLines(stepsText),
    });
    setDraft(null);
    router.replace({ pathname: "/recipe/[id]", params: { id } });
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.hint}>Extracted from {draft.sourceName} — review before saving.</Text>

      <Text style={styles.label}>Title</Text>
      <TextInput style={styles.input} value={title} onChangeText={setTitle} />

      <Text style={styles.label}>Ingredients (one per line)</Text>
      <TextInput
        style={[styles.input, styles.multiline]}
        value={ingredientsText}
        onChangeText={setIngredientsText}
        multiline
      />

      <Text style={styles.label}>Steps (one per line)</Text>
      <TextInput style={[styles.input, styles.multiline]} value={stepsText} onChangeText={setStepsText} multiline />

      <Pressable
        style={[styles.button, (saving || !title.trim()) && styles.buttonDisabled]}
        onPress={handleSave}
        disabled={saving || !title.trim()}
      >
        <Text style={styles.buttonText}>{saving ? "Saving…" : "Save Recipe"}</Text>
      </Pressable>
    </ScrollView>
  );
}

function splitLines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

const styles = StyleSheet.create({
  container: { padding: 16, gap: 8, paddingBottom: 48 },
  hint: { color: "#777", fontSize: 13, marginBottom: 8 },
  label: { fontSize: 13, fontWeight: "600", color: "#555", marginTop: 12 },
  input: { borderWidth: 1, borderColor: "#DDD", borderRadius: 8, padding: 12, fontSize: 15 },
  multiline: { minHeight: 120, textAlignVertical: "top" },
  button: { backgroundColor: "#111", borderRadius: 8, padding: 14, alignItems: "center", marginTop: 24 },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: "#fff", fontWeight: "600" },
});
