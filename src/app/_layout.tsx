
import { Stack, router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  View,
} from "react-native";

import { getSupabaseSession } from "../services/supabaseAuth";

import {
  initializeDatabase,
  seedPythonTopics,
  seedSubjects,
  testDatabase,
} from "../services/database";

import {
  ThemeProvider,
  useAppTheme,
} from "../services/ThemeContext";

function AppNavigator() {
  const [checkingAuth, setCheckingAuth] = useState(true);
  const { theme, isReady } = useAppTheme();

  useEffect(() => {
    let isMounted = true;

    const checkAuthentication = async () => {
      // Initialize the local SQLite database.
      try {
        await initializeDatabase();
        console.log("Local SQLite database initialized.");

        await seedSubjects();
        console.log("Default subjects seeded successfully.");

        await seedPythonTopics();
        console.log("Default Python topics seeded successfully.");

        const databaseWorks = await testDatabase();

        if (!databaseWorks) {
          console.error("SQLite READ/WRITE test failed!");
        } else {
          console.log("SQLite READ/WRITE test passed!");
        }
      } catch (error) {
        console.error("Database initialization failed:", error);
      }

      // Check the Supabase authentication session.
      try {
        const session = await getSupabaseSession();

        if (!isMounted) return;

        if (session) {
          router.replace("/(tabs)");
        } else {
          router.replace("/login");
        }
      } catch (error) {
        console.error("Authentication check failed:", error);

        if (isMounted) {
          router.replace("/login");
        }
      } finally {
        if (isMounted) {
          setCheckingAuth(false);
        }
      }
    };

    checkAuthentication();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <View style={{ flex: 1, backgroundColor: theme.colors.background }}>
      {/* Keep the Stack mounted before navigating. */}
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: theme.colors.background,
          },
        }}
      >
        <Stack.Screen name="login" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="chat" />
      </Stack>

      {/* Loading overlay while database and authentication initialize. */}
      {(!isReady || checkingAuth) && (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              justifyContent: "center",
              alignItems: "center",
              backgroundColor: theme.colors.background,
            },
          ]}
        >
          <ActivityIndicator
            size="large"
            color={theme.colors.primary}
          />
        </View>
      )}
    </View>
  );
}

export default function RootLayout() {
  return (
    <ThemeProvider>
      <AppNavigator />
    </ThemeProvider>
  );
}
