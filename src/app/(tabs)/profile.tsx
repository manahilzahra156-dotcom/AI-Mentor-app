
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

import { removeToken } from "../../services/authStorage";
import { getSupabaseSession, signOutWithSupabase } from "../../services/supabaseAuth";
import { useAppTheme } from "../../services/ThemeContext";

export default function ProfileScreen() {
  const { theme, mode, setThemeMode } = useAppTheme();
  const colors = theme.colors;
  const styles = createStyles(colors);

  const [notifications, setNotifications] = useState(true);
  const [fullName, setFullName] = useState("AI Mentor Student");
  const [email, setEmail] = useState("Student Account");
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      setLoading(true);

      const session = await getSupabaseSession();

      if (session?.user) {
        const metadata = session.user.user_metadata ?? {};

        setFullName(
          metadata.full_name?.trim() ||
          session.user.email?.split("@")[0] ||
          "AI Mentor Student"
        );

        setEmail(session.user.email || "Student Account");
      }
    } catch (error) {
      console.error("Profile loading failed:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadProfile();
    }, [loadProfile])
  );

  const handleLogout = () => {
    if (loggingOut) return;

    Alert.alert(
      "Log Out",
      "Are you sure you want to log out?",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Log Out",
          style: "destructive",
          onPress: async () => {
            try {
              setLoggingOut(true);

              await signOutWithSupabase();
              await removeToken();

              router.replace("/login");
            } catch (error) {
              console.error("Logout failed:", error);

              Alert.alert(
                "Logout Failed",
                "Unable to log out. Please try again."
              );

              setLoggingOut(false);
            }
          },
        },
      ]
    );
  };

  const handleLearningGoals = () => {
    Alert.alert(
      "Learning Goals",
      "Continue learning every day, complete lessons, and take quizzes to achieve your learning goals."
    );
  };

  const handleStudyProgress = () => {
    router.push("/(tabs)/progress");
  };

  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("") || "S";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
        <Text style={styles.headerSubtitle}>
          Manage your AI Mentor account
        </Text>
      </View>

      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.avatarText}>{initials}</Text>
          )}
        </View>

        <View style={styles.profileInfo}>
          <Text style={styles.name} numberOfLines={1}>
            {loading ? "Loading profile..." : fullName}
          </Text>

          <Text style={styles.email} numberOfLines={1}>
            {email}
          </Text>

          <View style={styles.studentBadge}>
            <Text style={styles.studentBadgeText}>AI MENTOR STUDENT</Text>
          </View>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Learning</Text>

      <View style={styles.card}>
        <Pressable
          style={({ pressed }) => [
            styles.settingRow,
            pressed && styles.rowPressed,
          ]}
          onPress={handleLearningGoals}
        >
          <View style={styles.iconBox}>
            <Text style={styles.icon}>📚</Text>
          </View>

          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Learning Goals</Text>
            <Text style={styles.settingSubtitle}>
              Tips to manage your study goals
            </Text>
          </View>

          <Text style={styles.arrow}>›</Text>
        </Pressable>

        <View style={styles.divider} />

        <Pressable
          style={({ pressed }) => [
            styles.settingRow,
            pressed && styles.rowPressed,
          ]}
          onPress={handleStudyProgress}
        >
          <View style={styles.iconBox}>
            <Text style={styles.icon}>🎯</Text>
          </View>

          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Study Progress</Text>
            <Text style={styles.settingSubtitle}>
              View your learning progress
            </Text>
          </View>

          <Text style={styles.arrow}>›</Text>
        </Pressable>
      </View>

      <Text style={styles.sectionTitle}>Preferences</Text>

      <View style={styles.card}>
        <View style={styles.settingRow}>
          <View style={styles.iconBox}>
            <Text style={styles.icon}>🔔</Text>
          </View>

          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Notifications</Text>
            <Text style={styles.settingSubtitle}>
              {notifications
                ? "Learning reminders enabled"
                : "Learning reminders disabled"}
            </Text>
          </View>

          <Switch
            value={notifications}
            onValueChange={setNotifications}
            trackColor={{
              false: colors.border,
              true: colors.primary,
            }}
            thumbColor="#FFFFFF"
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.settingRow}>
          <View style={styles.iconBox}>
            <Text style={styles.icon}>
              {mode === "dark" ? "🌙" : "☀️"}
            </Text>
          </View>

          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Dark Mode</Text>
            <Text style={styles.settingSubtitle}>
              {mode === "dark"
                ? "Dark appearance is enabled"
                : "Light appearance is enabled"}
            </Text>
          </View>

          <Switch
            value={mode === "dark"}
            onValueChange={(enabled) =>
              setThemeMode(enabled ? "dark" : "light")
            }
            trackColor={{
              false: colors.border,
              true: colors.primary,
            }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      <Text style={styles.sectionTitle}>Security</Text>

      <View style={styles.card}>
        <View style={styles.settingRow}>
          <View style={styles.iconBox}>
            <Text style={styles.icon}>🔐</Text>
          </View>

          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>
              Secure Authentication
            </Text>
            <Text style={styles.settingSubtitle}>
              Supabase authentication is enabled
            </Text>
          </View>

          <View style={styles.secureBadge}>
            <Text style={styles.secureBadgeText}>Secure</Text>
          </View>
        </View>

        <View style={styles.divider} />

        <View style={styles.settingRow}>
          <View style={styles.iconBox}>
            <Text style={styles.icon}>🛡️</Text>
          </View>

          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>
              Secure Token Storage
            </Text>
            <Text style={styles.settingSubtitle}>
              Authentication session is stored securely
            </Text>
          </View>
        </View>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.logoutButton,
          pressed && styles.logoutButtonPressed,
          loggingOut && styles.disabledButton,
        ]}
        onPress={handleLogout}
        disabled={loggingOut}
      >
        {loggingOut ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <>
            <Text style={styles.logoutIcon}>↪</Text>
            <Text style={styles.logoutText}>Log Out</Text>
          </>
        )}
      </Pressable>

      <Text style={styles.version}>AI Mentor • Version 1.0.0</Text>
    </ScrollView>
  );
}

function createStyles(
  colors: typeof import("../../constants/theme").lightTheme.colors
) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },

    content: {
      paddingBottom: 40,
    },

    header: {
      backgroundColor: colors.primaryDark,
      paddingTop: 60,
      paddingHorizontal: 20,
      paddingBottom: 28,
      borderBottomLeftRadius: 26,
      borderBottomRightRadius: 26,
    },

    headerTitle: {
      color: "#FFFFFF",
      fontSize: 28,
      fontWeight: "800",
    },

    headerSubtitle: {
      color: "#E9DDFF",
      fontSize: 14,
      marginTop: 5,
    },

    profileCard: {
      marginHorizontal: 16,
      marginTop: 16,
      backgroundColor: colors.surface,
      borderRadius: 20,
      padding: 18,
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },

    avatar: {
      width: 62,
      height: 62,
      borderRadius: 31,
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
    },

    avatarText: {
      color: "#FFFFFF",
      fontSize: 26,
      fontWeight: "800",
    },

    profileInfo: {
      flex: 1,
      marginLeft: 14,
    },

    name: {
      fontSize: 17,
      fontWeight: "800",
      color: colors.text,
    },

    email: {
      marginTop: 4,
      fontSize: 12,
      color: colors.textSecondary,
    },

    studentBadge: {
      alignSelf: "flex-start",
      backgroundColor: colors.surfaceSecondary,
      borderRadius: 7,
      paddingHorizontal: 8,
      paddingVertical: 4,
      marginTop: 7,
    },

    studentBadgeText: {
      color: colors.primary,
      fontSize: 8,
      fontWeight: "900",
      letterSpacing: 0.7,
    },

    sectionTitle: {
      marginTop: 25,
      marginBottom: 10,
      marginHorizontal: 18,
      fontSize: 16,
      fontWeight: "800",
      color: colors.text,
    },

    card: {
      marginHorizontal: 16,
      backgroundColor: colors.surface,
      borderRadius: 18,
      paddingHorizontal: 15,
      borderWidth: 1,
      borderColor: colors.border,
    },

    settingRow: {
      minHeight: 72,
      flexDirection: "row",
      alignItems: "center",
    },

    rowPressed: {
      opacity: 0.65,
    },

    iconBox: {
      width: 42,
      height: 42,
      borderRadius: 13,
      backgroundColor: colors.surfaceSecondary,
      justifyContent: "center",
      alignItems: "center",
    },

    icon: {
      fontSize: 20,
    },

    settingInfo: {
      flex: 1,
      marginLeft: 12,
      marginRight: 8,
    },

    settingTitle: {
      fontSize: 14,
      fontWeight: "700",
      color: colors.text,
    },

    settingSubtitle: {
      marginTop: 4,
      fontSize: 11,
      color: colors.textSecondary,
    },

    arrow: {
      fontSize: 27,
      color: colors.textMuted,
    },

    divider: {
      height: 1,
      backgroundColor: colors.border,
    },

    secureBadge: {
      backgroundColor: colors.primaryLight,
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 10,
    },

    secureBadgeText: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "800",
    },

    logoutButton: {
      marginHorizontal: 16,
      marginTop: 28,
      height: 52,
      borderRadius: 15,
      backgroundColor: colors.danger,
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
    },

    logoutButtonPressed: {
      opacity: 0.75,
    },

    disabledButton: {
      opacity: 0.65,
    },

    logoutIcon: {
      color: "#FFFFFF",
      fontSize: 20,
      marginRight: 8,
    },

    logoutText: {
      color: "#FFFFFF",
      fontSize: 16,
      fontWeight: "800",
    },

    version: {
      textAlign: "center",
      marginTop: 18,
      color: colors.textMuted,
      fontSize: 11,
    },
  });
}
