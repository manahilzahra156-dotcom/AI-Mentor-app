
import * as Network from "expo-network";
import { Stack, router } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  StyleSheet,
  View,
} from "react-native";

import {
  getCachedUserId,
  saveCachedUserId,
} from "../services/authStorage";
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
      // Initialize local SQLite database first.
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

      try {
        const session = await getSupabaseSession();

        if (!isMounted) return;

        if (session?.user?.id) {
          await saveCachedUserId(session.user.id);

          if (!isMounted) return;

          console.log("Online authentication session restored.");
          router.replace("/(tabs)");
          return;
        }

        // No active session: offline access requires a previously
        // authenticated account and confirmed lack of internet.
        const networkState = await Network.getNetworkStateAsync();

        const isOffline =
          networkState.isConnected === false ||
          networkState.isInternetReachable === false;

        const cachedUserId = await getCachedUserId();

        if (!isMounted) return;

        if (isOffline && cachedUserId) {
          console.log("Opening previously authenticated offline workspace.");
          router.replace("/(tabs)");
        } else {
          console.log("No valid online session. Login required.");
          router.replace("/login");
        }
      } catch (error) {
        console.error("Authentication check failed:", error);

        try {
          const networkState = await Network.getNetworkStateAsync();

          const isOffline =
            networkState.isConnected === false ||
            networkState.isInternetReachable === false;

          const cachedUserId = await getCachedUserId();

          if (!isMounted) return;

          if (isOffline && cachedUserId) {
            console.log("Opening cached offline workspace.");
            router.replace("/(tabs)");
          } else {
            router.replace("/login");
          }
        } catch (offlineError) {
          console.error("Offline authentication check failed:", offlineError);

          if (isMounted) {
            router.replace("/login");
          }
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
