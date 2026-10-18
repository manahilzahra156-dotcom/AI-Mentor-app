import { router } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

import { removeToken } from "../../services/authStorage";

export default function ProfileScreen() {
  const [notifications, setNotifications] = useState(true);
  const [darkMode, setDarkMode] = useState(false);

  const handleLogout = async () => {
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
              await removeToken();
              router.replace("/login");
            } catch (error) {
              console.error("Logout failed:", error);

              Alert.alert(
                "Error",
                "Unable to log out. Please try again."
              );
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Profile</Text>
        <Text style={styles.headerSubtitle}>
          Manage your AI Mentor account
        </Text>
      </View>

      {/* Profile Card */}
      <View style={styles.profileCard}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>M</Text>
        </View>

        <View style={styles.profileInfo}>
          <Text style={styles.name}>AI Mentor Student</Text>
          <Text style={styles.email}>Student Account</Text>
        </View>
      </View>

      {/* Learning Section */}
      <Text style={styles.sectionTitle}>Learning</Text>

      <View style={styles.card}>
        <View style={styles.settingRow}>
          <View style={styles.iconBox}>
            <Text style={styles.icon}>📚</Text>
          </View>

          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Learning Goals</Text>
            <Text style={styles.settingSubtitle}>
              Manage your study goals
            </Text>
          </View>

          <Text style={styles.arrow}>›</Text>
        </View>

        <View style={styles.divider} />

        <View style={styles.settingRow}>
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
        </View>
      </View>

      {/* Preferences */}
      <Text style={styles.sectionTitle}>Preferences</Text>

      <View style={styles.card}>
        <View style={styles.settingRow}>
          <View style={styles.iconBox}>
            <Text style={styles.icon}>🔔</Text>
          </View>

          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Notifications</Text>
            <Text style={styles.settingSubtitle}>
              Receive learning reminders
            </Text>
          </View>

          <Switch
            value={notifications}
            onValueChange={setNotifications}
          />
        </View>

        <View style={styles.divider} />

        <View style={styles.settingRow}>
          <View style={styles.iconBox}>
            <Text style={styles.icon}>🌙</Text>
          </View>

          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Dark Mode</Text>
            <Text style={styles.settingSubtitle}>
              Change app appearance
            </Text>
          </View>

          <Switch
            value={darkMode}
            onValueChange={setDarkMode}
          />
        </View>
      </View>

      {/* Security */}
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
              JWT authentication is enabled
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
              Authentication token is stored securely
            </Text>
          </View>
        </View>
      </View>

      {/* Logout */}
      <Pressable
        style={({ pressed }) => [
          styles.logoutButton,
          pressed && styles.logoutButtonPressed,
        ]}
        onPress={handleLogout}
      >
        <Text style={styles.logoutIcon}>↪</Text>
        <Text style={styles.logoutText}>Log Out</Text>
      </Pressable>

      <Text style={styles.version}>AI Mentor • Version 1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F7FB",
  },

  content: {
    paddingBottom: 40,
  },

  header: {
    backgroundColor: "#172554",
    paddingTop: 60,
    paddingHorizontal: 20,
    paddingBottom: 25,
    borderBottomLeftRadius: 26,
    borderBottomRightRadius: 26,
  },

  headerTitle: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "800",
  },

  headerSubtitle: {
    color: "#CBD5E1",
    fontSize: 14,
    marginTop: 5,
  },

  profileCard: {
    marginHorizontal: 16,
    marginTop: -5,
    backgroundColor: "#FFFFFF",
    borderRadius: 20,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  avatar: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: "#6D4AFF",
    justifyContent: "center",
    alignItems: "center",
  },

  avatarText: {
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "800",
  },

  profileInfo: {
    marginLeft: 14,
  },

  name: {
    fontSize: 17,
    fontWeight: "800",
    color: "#172554",
  },

  email: {
    marginTop: 4,
    fontSize: 13,
    color: "#6B7280",
  },

  sectionTitle: {
    marginTop: 25,
    marginBottom: 10,
    marginHorizontal: 18,
    fontSize: 16,
    fontWeight: "800",
    color: "#172554",
  },

  card: {
    marginHorizontal: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    paddingHorizontal: 15,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  settingRow: {
    minHeight: 72,
    flexDirection: "row",
    alignItems: "center",
  },

  iconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: "#F1EEFF",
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
    color: "#1F2937",
  },

  settingSubtitle: {
    marginTop: 4,
    fontSize: 11,
    color: "#6B7280",
  },

  arrow: {
    fontSize: 27,
    color: "#9CA3AF",
  },

  divider: {
    height: 1,
    backgroundColor: "#E5E7EB",
  },

  secureBadge: {
    backgroundColor: "#DCFCE7",
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
  },

  secureBadgeText: {
    color: "#15803D",
    fontSize: 10,
    fontWeight: "800",
  },

  logoutButton: {
    marginHorizontal: 16,
    marginTop: 28,
    height: 52,
    borderRadius: 15,
    backgroundColor: "#EF4444",
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },

  logoutButtonPressed: {
    opacity: 0.75,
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
    color: "#9CA3AF",
    fontSize: 11,
  },
});