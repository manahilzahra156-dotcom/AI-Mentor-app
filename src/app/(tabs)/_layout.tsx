import { Tabs } from "expo-router";

export default function TabsLayout() {
  return (
    <Tabs>
      <Tabs.Screen
        name="index"
        options={{ title: "Home", headerShown: false }}
      />

      <Tabs.Screen
        name="topics"
        options={{ title: "Learn", headerShown: false }}
      />

      <Tabs.Screen
        name="practice"
        options={{ title: "Practice", headerShown: false }}
      />

      <Tabs.Screen
        name="progress"
        options={{ title: "Progress", headerShown: false }}
      />

      <Tabs.Screen
        name="profile"
        options={{ title: "Profile", headerShown: false }}
      />

      <Tabs.Screen
        name="explore"
        options={{ href: null }}
      />
    </Tabs>
  );
}