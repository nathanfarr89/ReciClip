import { FlatList, StyleSheet, Text, View } from "react-native";
import { useSavedRecipes } from "../../src/hooks/useSavedRecipes";
import { RecipeCard } from "../../src/components/RecipeCard";

export default function RecipesScreen() {
  const { recipes } = useSavedRecipes();

  if (recipes.length === 0) {
    return (
      <View style={styles.empty}>
        <Text style={styles.emptyText}>No recipes saved yet. Paste a link on the Add tab to get started.</Text>
      </View>
    );
  }

  return (
    <FlatList
      data={recipes}
      keyExtractor={(item) => item.id}
      contentContainerStyle={styles.list}
      renderItem={({ item }) => <RecipeCard recipe={item} />}
    />
  );
}

const styles = StyleSheet.create({
  list: { paddingTop: 16, paddingBottom: 32 },
  empty: { flex: 1, alignItems: "center", justifyContent: "center", padding: 32 },
  emptyText: { textAlign: "center", color: "#777", fontSize: 15 },
});
