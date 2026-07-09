import { Tabs } from "expo-router";

export default function TabsLayout() {
  return (
    <Tabs>
      <Tabs.Screen name="index" options={{ title: "Recipes" }} />
      <Tabs.Screen name="add" options={{ title: "Add" }} />
    </Tabs>
  );
}
