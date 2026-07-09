import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { router } from "expo-router";
import { useExtractRecipe } from "../../src/hooks/useExtractRecipe";
import { useClipboardRecipeUrl } from "../../src/hooks/useClipboardRecipeUrl";
import { useDraftExtractionStore } from "../../src/state/draftExtractionStore";
import { HiddenExtractionWebView } from "../../src/extraction/HiddenExtractionWebView";

export default function AddScreen() {
  const [url, setUrl] = useState("");
  const { detectedUrl, dismiss } = useClipboardRecipeUrl();
  const setDraft = useDraftExtractionStore((state) => state.setDraft);
  const extraction = useExtractRecipe();

  async function runExtraction(targetUrl: string) {
    if (!targetUrl.trim()) return;
    try {
      const result = await extraction.mutateAsync(targetUrl.trim());
      setDraft(result.recipe);
      router.push("/review");
    } catch {
      // extraction.error renders the message below
    }
  }

  return (
    <View style={styles.container}>
      {detectedUrl && (
        <View style={styles.clipboardBanner}>
          <Pressable
            style={styles.clipboardBannerTouch}
            onPress={() => {
              setUrl(detectedUrl);
              runExtraction(detectedUrl);
            }}
          >
            <Text style={styles.clipboardBannerText} numberOfLines={1}>
              Paste recipe link? {detectedUrl}
            </Text>
          </Pressable>
          <Pressable onPress={dismiss} hitSlop={8}>
            <Text style={styles.dismiss}>Dismiss</Text>
          </Pressable>
        </View>
      )}

      <Text style={styles.label}>Recipe URL</Text>
      <TextInput
        style={styles.input}
        placeholder="https://example.com/recipe"
        value={url}
        onChangeText={setUrl}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        editable={!extraction.isPending}
      />

      <Pressable
        style={[styles.button, (!url.trim() || extraction.isPending) && styles.buttonDisabled]}
        onPress={() => runExtraction(url)}
        disabled={!url.trim() || extraction.isPending}
      >
        <Text style={styles.buttonText}>{extraction.isPending ? "Extracting…" : "Extract Recipe"}</Text>
      </Pressable>

      {extraction.isPending && <ActivityIndicator style={styles.spinner} />}
      {extraction.isError && <Text style={styles.error}>{extraction.error.message}</Text>}

      <HiddenExtractionWebView
        url={extraction.pendingWebViewUrl}
        onMessage={extraction.handleWebViewMessage}
        onError={extraction.handleWebViewError}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16, gap: 12 },
  label: { fontSize: 13, color: "#555", fontWeight: "600" },
  input: {
    borderWidth: 1,
    borderColor: "#DDD",
    borderRadius: 8,
    padding: 12,
    fontSize: 15,
  },
  button: {
    backgroundColor: "#111",
    borderRadius: 8,
    padding: 14,
    alignItems: "center",
  },
  buttonDisabled: { opacity: 0.4 },
  buttonText: { color: "#fff", fontWeight: "600" },
  spinner: { marginTop: 8 },
  error: { color: "#B00020", fontSize: 14 },
  clipboardBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#EAF3FF",
    borderRadius: 8,
    padding: 10,
  },
  clipboardBannerTouch: { flex: 1 },
  clipboardBannerText: { color: "#0B5FFF", fontSize: 13 },
  dismiss: { color: "#777", fontSize: 13 },
});
