import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import { Link } from "expo-router";
import type { SavedRecipe } from "@reciclip/shared";

export function RecipeCard({ recipe }: { recipe: SavedRecipe }) {
  return (
    <Link href={{ pathname: "/recipe/[id]", params: { id: recipe.id } }} asChild>
      <Pressable style={styles.card}>
        {recipe.imageUrl ? (
          <Image source={{ uri: recipe.imageUrl }} style={styles.image} />
        ) : (
          <View style={[styles.image, styles.imagePlaceholder]} />
        )}
        <View style={styles.body}>
          <Text style={styles.title} numberOfLines={2}>
            {recipe.title}
          </Text>
          <Text style={styles.source}>{recipe.sourceName}</Text>
        </View>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    gap: 12,
    padding: 12,
    borderRadius: 12,
    backgroundColor: "#F5F5F5",
    marginHorizontal: 16,
    marginBottom: 12,
  },
  image: { width: 64, height: 64, borderRadius: 8 },
  imagePlaceholder: { backgroundColor: "#DDD" },
  body: { flex: 1, justifyContent: "center", gap: 4 },
  title: { fontSize: 16, fontWeight: "600" },
  source: { fontSize: 13, color: "#777" },
});
