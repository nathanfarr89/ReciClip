import { Alert, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { useSavedRecipe } from "../../src/hooks/useSavedRecipes";
import { useDeleteRecipe } from "../../src/hooks/useSaveRecipe";

export default function RecipeDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { recipe } = useSavedRecipe(id);
  const deleteRecipe = useDeleteRecipe();

  if (!recipe) {
    return (
      <View style={styles.center}>
        <Text>Recipe not found.</Text>
      </View>
    );
  }

  function confirmDelete() {
    Alert.alert("Delete recipe?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          await deleteRecipe(recipe!.id);
          router.back();
        },
      },
    ]);
  }

  const meta = [recipe.servings, formatMinutes(recipe.totalTimeMinutes)].filter(Boolean).join(" · ");

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {recipe.imageUrl && <Image source={{ uri: recipe.imageUrl }} style={styles.image} />}

      <Text style={styles.title}>{recipe.title}</Text>
      <Pressable onPress={() => Linking.openURL(recipe.sourceUrl)}>
        <Text style={styles.source}>{recipe.sourceName}</Text>
      </Pressable>
      {meta ? <Text style={styles.meta}>{meta}</Text> : null}
      {recipe.description ? <Text style={styles.description}>{recipe.description}</Text> : null}

      <Text style={styles.sectionTitle}>Ingredients</Text>
      {recipe.ingredients.map((ingredient, i) => (
        <Text key={i} style={styles.listItem}>
          •  {ingredient}
        </Text>
      ))}

      <Text style={styles.sectionTitle}>Steps</Text>
      {recipe.steps.map((step, i) => (
        <Text key={i} style={styles.listItem}>
          {i + 1}.  {step}
        </Text>
      ))}

      <Pressable style={styles.deleteButton} onPress={confirmDelete}>
        <Text style={styles.deleteButtonText}>Delete recipe</Text>
      </Pressable>
    </ScrollView>
  );
}

function formatMinutes(minutes: number | undefined): string | null {
  if (!minutes) return null;
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 48, gap: 4 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  image: { width: "100%", height: 220, borderRadius: 12, marginBottom: 12 },
  title: { fontSize: 22, fontWeight: "700" },
  source: { color: "#0B5FFF", fontSize: 13, marginTop: 2 },
  meta: { color: "#777", fontSize: 13, marginTop: 4 },
  description: { fontSize: 14, color: "#444", marginTop: 8 },
  sectionTitle: { fontSize: 17, fontWeight: "700", marginTop: 20, marginBottom: 8 },
  listItem: { fontSize: 15, lineHeight: 22 },
  deleteButton: { marginTop: 32, alignItems: "center", padding: 12 },
  deleteButtonText: { color: "#B00020", fontWeight: "600" },
});
