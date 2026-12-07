
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import {
  signInWithSupabase,
  signUpWithSupabase,
} from "../services/supabaseAuth";

import { supabase } from "../services/supabase";
import { useAppTheme } from "../services/ThemeContext";

export default function LoginScreen() {
  const { theme } = useAppTheme();
  const colors = theme.colors;
  const styles = createStyles(colors);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [loading, setLoading] = useState(false);

  const isValidEmail = (value: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

  const handleForgotPassword = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      Alert.alert(
        "Email required",
        "Please enter your registered email address first."
      );
      return;
    }

    if (!isValidEmail(cleanEmail)) {
      Alert.alert("Invalid email", "Please enter a valid email address.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.resetPasswordForEmail(
        cleanEmail
      );

      if (error) throw error;

      Alert.alert(
        "Password reset email sent",
        "If an account exists for this email, you will receive a password reset link. Please check your inbox and spam folder."
      );
    } catch (error) {
      console.error("Password reset error:", error);

      Alert.alert(
        "Password reset failed",
        error instanceof Error
          ? error.message
          : "Unable to send the password reset email. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    const cleanEmail = email.trim().toLowerCase();

    if (isRegister && !fullName.trim()) {
      Alert.alert("Required", "Please enter your full name.");
      return;
    }

    if (!cleanEmail || !password.trim()) {
      Alert.alert("Required", "Please enter your email and password.");
      return;
    }

    if (!isValidEmail(cleanEmail)) {
      Alert.alert("Invalid email", "Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      Alert.alert(
        "Invalid password",
        "Password must be at least 8 characters."
      );
      return;
    }

    setLoading(true);

    try {
      if (isRegister) {
        const data = await signUpWithSupabase(
          cleanEmail,
          password,
          fullName.trim()
        );

        setPassword("");
        setFullName("");
        setIsRegister(false);

        if (!data.session) {
          Alert.alert(
            "Registration successful",
            "Please check your email and confirm your account before logging in."
          );
        } else {
          Alert.alert(
            "Account created",
            "Your account has been created successfully.",
            [
              {
                text: "Continue",
                onPress: () => router.replace("/(tabs)"),
              },
            ]
          );
        }

        return;
      }

      await signInWithSupabase(cleanEmail, password);
      setPassword("");

      Alert.alert("Welcome!", "Login successful.", [
        {
          text: "Continue",
          onPress: () => router.replace("/(tabs)"),
        },
      ]);
    } catch (error) {
      console.error("Authentication error:", error);

      Alert.alert(
        isRegister ? "Registration failed" : "Login failed",
        error instanceof Error
          ? error.message
          : "Unable to complete authentication."
      );
    } finally {
      setLoading(false);
    }
  };

  const toggleAuthMode = () => {
    setIsRegister((previous) => !previous);
    setPassword("");
    setFullName("");
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.brandSection}>
          <View style={styles.logoContainer}>
            <Image
              source={require("../../assets/images/ai-mentor-logo.png")}
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>

          <Text style={styles.title}>AI Mentor</Text>

          <Text style={styles.subtitle}>
            Your personal AI-powered learning assistant
          </Text>

          <View style={styles.brandTag}>
            <Text style={styles.brandTagText}>
              LEARN SMARTER • GROW FASTER
            </Text>
          </View>
        </View>

        <View style={styles.formCard}>
          <Text style={styles.formTitle}>
            {isRegister ? "Create your account" : "Welcome back!"}
          </Text>

          <Text style={styles.formSubtitle}>
            {isRegister
              ? "Start your personalized learning journey."
              : "Continue your learning journey with AI Mentor."}
          </Text>

          {isRegister && (
            <View style={styles.fieldContainer}>
              <Text style={styles.fieldLabel}>Full Name</Text>

              <TextInput
                style={styles.input}
                placeholder="Enter your full name"
                placeholderTextColor={colors.textMuted}
                value={fullName}
                onChangeText={setFullName}
                autoCapitalize="words"
                autoCorrect={false}
                editable={!loading}
                returnKeyType="next"
              />
            </View>
          )}

          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Email Address</Text>

            <TextInput
              style={styles.input}
              placeholder="Enter your email"
              placeholderTextColor={colors.textMuted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
              returnKeyType="next"
            />
          </View>

          <View style={styles.fieldContainer}>
            <Text style={styles.fieldLabel}>Password</Text>

            <TextInput
              style={styles.input}
              placeholder="At least 8 characters"
              placeholderTextColor={colors.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              editable={!loading}
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
            />

            {!isRegister && (
              <Pressable
                style={styles.forgotPasswordContainer}
                onPress={handleForgotPassword}
                disabled={loading}
              >
                <Text style={styles.forgotPasswordText}>
                  Forgot Password?
                </Text>
              </Pressable>
            )}
          </View>

          <Pressable
            style={({ pressed }) => [
              styles.button,
              loading && styles.buttonDisabled,
              pressed && !loading && styles.buttonPressed,
            ]}
            onPress={handleSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.buttonText}>
                {isRegister ? "Create Account  →" : "Login  →"}
              </Text>
            )}
          </Pressable>

          <View style={styles.switchContainer}>
            <Text style={styles.switchDescription}>
              {isRegister
                ? "Already have an account?"
                : "New to AI Mentor?"}
            </Text>

            <Pressable onPress={toggleAuthMode} disabled={loading}>
              <Text style={styles.switchText}>
                {isRegister ? "Login" : "Create an account"}
              </Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.footer}>
          Learn. Practice. Improve. Repeat. ✨
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function createStyles(
  colors: typeof import("../constants/theme").lightTheme.colors
) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },

    scrollContent: {
      flexGrow: 1,
      justifyContent: "center",
      paddingHorizontal: 23,
      paddingVertical: 35,
    },

    brandSection: {
      alignItems: "center",
      marginBottom: 27,
    },

    logoContainer: {
      width: 88,
      height: 88,
      borderRadius: 27,
      backgroundColor: colors.primaryLight,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 13,
      borderWidth: 1,
      borderColor: colors.border,
    },

    logoImage: {
      width: 76,
      height: 76,
    },

    title: {
      fontSize: 32,
      fontWeight: "900",
      color: colors.text,
    },

    subtitle: {
      fontSize: 12,
      color: colors.textSecondary,
      textAlign: "center",
      marginTop: 7,
    },

    brandTag: {
      backgroundColor: colors.primaryLight,
      borderRadius: 20,
      paddingHorizontal: 13,
      paddingVertical: 7,
      marginTop: 14,
    },

    brandTagText: {
      fontSize: 9,
      fontWeight: "900",
      letterSpacing: 1,
      color: colors.primary,
    },

    formCard: {
      backgroundColor: colors.surface,
      borderRadius: 23,
      padding: 21,
      borderWidth: 1,
      borderColor: colors.border,
    },

    formTitle: {
      fontSize: 22,
      fontWeight: "900",
      color: colors.text,
    },

    formSubtitle: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 6,
      marginBottom: 22,
      lineHeight: 18,
    },

    fieldContainer: {
      marginBottom: 15,
    },

    fieldLabel: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 8,
    },

    input: {
      width: "100%",
      height: 51,
      backgroundColor: colors.input,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 13,
      paddingHorizontal: 14,
      fontSize: 14,
      color: colors.text,
    },

    forgotPasswordContainer: {
      alignSelf: "flex-end",
      marginTop: 11,
      paddingVertical: 4,
    },

    forgotPasswordText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "800",
    },

    button: {
      width: "100%",
      height: 53,
      backgroundColor: colors.primary,
      borderRadius: 14,
      justifyContent: "center",
      alignItems: "center",
      marginTop: 7,
    },

    buttonDisabled: {
      opacity: 0.6,
    },

    buttonPressed: {
      opacity: 0.8,
    },

    buttonText: {
      color: "#FFFFFF",
      fontSize: 15,
      fontWeight: "900",
    },

    switchContainer: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
      flexWrap: "wrap",
      marginTop: 22,
      gap: 5,
    },

    switchDescription: {
      color: colors.textSecondary,
      fontSize: 12,
    },

    switchText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "900",
    },

    footer: {
      textAlign: "center",
      color: colors.textMuted,
      fontSize: 11,
      marginTop: 24,
      fontWeight: "600",
    },
  });
}
