
import { router } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

import { useAppTheme } from "../services/ThemeContext";
import { saveAssessment } from "../services/assessmentStorage";
import { getSupabaseSession } from "../services/supabaseAuth";

const BACKEND_URL = "http://192.168.100.24:3000";

type AssessmentKind = "quiz" | "assignment";

type QuestionType =
  | "mcq"
  | "short_answer"
  | "code"
  | "scenario";

const QUESTION_TYPES: {
  value: QuestionType;
  label: string;
  description: string;
}[] = [
  {
    value: "mcq",
    label: "MCQ",
    description: "Multiple-choice questions",
  },
  {
    value: "short_answer",
    label: "Short Answer",
    description: "Written explanations",
  },
  {
    value: "code",
    label: "Coding",
    description: "Programming problems",
  },
  {
    value: "scenario",
    label: "Scenario",
    description: "Practical situations",
  },
];

const DIFFICULTIES = ["Easy", "Medium", "Hard", "Adaptive"] as const;

export default function AssessmentCreateScreen() {
  const { theme } = useAppTheme();
  const colors = theme.colors;
  const styles = createStyles(colors);

  const [kind, setKind] = useState<AssessmentKind>("quiz");
  const [course, setCourse] = useState("");
  const [topic, setTopic] = useState("");
  const [topicContent, setTopicContent] = useState("");
  const [count, setCount] = useState("10");
  const [difficulty, setDifficulty] =
    useState<(typeof DIFFICULTIES)[number]>("Adaptive");

  const [selectedTypes, setSelectedTypes] = useState<QuestionType[]>([
    "mcq",
    "short_answer",
  ]);

  const [loading, setLoading] = useState(false);

  function toggleType(type: QuestionType) {
    setSelectedTypes((previous) => {
      if (previous.includes(type)) {
        return previous.filter((item) => item !== type);
      }

      return [...previous, type];
    });
  }

  async function generateAssessment() {
    const cleanCourse = course.trim();
    const cleanTopic = topic.trim();
    const cleanCount = Number(count);

    if (!cleanCourse || !cleanTopic) {
      Alert.alert(
        "Missing information",
        "Please enter both your course and topic."
      );
      return;
    }

    if (
      !Number.isInteger(cleanCount) ||
      cleanCount < 1 ||
      cleanCount > 50
    ) {
      Alert.alert(
        "Invalid count",
        "Choose between 1 and 50 questions or tasks."
      );
      return;
    }

    if (!selectedTypes.length) {
      Alert.alert(
        "Question type required",
        "Select at least one question type."
      );
      return;
    }

    setLoading(true);

    try {
      const session = await getSupabaseSession();

      if (!session?.access_token) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(
        `${BACKEND_URL}/assessments/generate`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            kind,
            course: cleanCourse,
            topic: cleanTopic,
            topicContent: topicContent.trim(),
            count: cleanCount,
            difficulty:
              difficulty === "Adaptive"
                ? "Adaptive"
                : difficulty.toLowerCase(),
            types: selectedTypes,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to generate the assessment."
        );
      }

      if (!data.success || !data.assessment) {
        throw new Error(
          "The server returned an invalid assessment."
        );
      }

      const assessment = data.assessment;

      if (
        !Array.isArray(assessment.items) ||
        assessment.items.length !== cleanCount
      ) {
        throw new Error(
          "The generated assessment is incomplete. Please try again."
        );
      }

      const assessmentId =
        `assessment_${Date.now()}_${Math.floor(
          Math.random() * 100000
        )}`;

      await saveAssessment({
        id: assessmentId,
        kind,
        title: assessment.title || "AI Assessment",
        course: cleanCourse,
        topic: cleanTopic,
        difficulty:
          difficulty === "Adaptive"
            ? "adaptive"
            : difficulty.toLowerCase(),
        questionCount: assessment.items.length,
        assessment:
          assessment as Record<string, unknown>,
      });

      Alert.alert(
        "Assessment generated!",
        `${assessment.title}\n\n${assessment.items.length} ${
          kind === "quiz" ? "questions" : "tasks"
        } generated and saved on this device.`,
        [
          {
            text: "OK",
            onPress: () => router.back(),
          },
        ]
      );
    } catch (error) {
      console.error("Assessment generation error:", error);

      Alert.alert(
        "Generation failed",
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>‹ Back to Practice</Text>
        </TouchableOpacity>

        <Text style={styles.eyebrow}>PERSONALIZED LEARNING</Text>
        <Text style={styles.title}>AI Assessment ✨</Text>
        <Text style={styles.subtitle}>
          Create a quiz or assignment tailored to your study material.
        </Text>

        <Text style={styles.label}>Assessment type</Text>

        <View style={styles.kindRow}>
          <TouchableOpacity
            style={[
              styles.kindButton,
              kind === "quiz" && styles.selectedKind,
            ]}
            onPress={() => setKind("quiz")}
          >
            <Text style={styles.kindEmoji}>📝</Text>
            <Text
              style={[
                styles.kindText,
                kind === "quiz" && styles.selectedText,
              ]}
            >
              Quiz
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.kindButton,
              kind === "assignment" && styles.selectedKind,
            ]}
            onPress={() => setKind("assignment")}
          >
            <Text style={styles.kindEmoji}>📚</Text>
            <Text
              style={[
                styles.kindText,
                kind === "assignment" && styles.selectedText,
              ]}
            >
              Assignment
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.label}>Course or subject</Text>

        <TextInput
          style={styles.input}
          placeholder="e.g. Python Programming"
          placeholderTextColor={colors.textMuted}
          value={course}
          onChangeText={setCourse}
        />

        <Text style={styles.label}>Topic</Text>

        <TextInput
          style={styles.input}
          placeholder="e.g. Functions and OOP"
          placeholderTextColor={colors.textMuted}
          value={topic}
          onChangeText={setTopic}
        />

        <Text style={styles.label}>Study material (optional)</Text>

        <Text style={styles.helper}>
          Add your lesson notes or topic information to help the AI
          create questions from your own material.
        </Text>

        <TextInput
          style={[styles.input, styles.multiline]}
          placeholder="Paste your lesson content here..."
          placeholderTextColor={colors.textMuted}
          value={topicContent}
          onChangeText={setTopicContent}
          multiline
          textAlignVertical="top"
          maxLength={12000}
        />

        <Text style={styles.label}>
          Number of {kind === "quiz" ? "questions" : "tasks"}
        </Text>

        <TextInput
          style={styles.input}
          placeholder="10"
          placeholderTextColor={colors.textMuted}
          value={count}
          onChangeText={(value) =>
            setCount(value.replace(/[^0-9]/g, ""))
          }
          keyboardType="number-pad"
          maxLength={2}
        />

        <Text style={styles.helper}>Choose between 1 and 50.</Text>

        <Text style={styles.label}>Difficulty level</Text>

        <View style={styles.difficultyRow}>
          {DIFFICULTIES.map((item) => {
            const selected = difficulty === item;

            return (
              <TouchableOpacity
                key={item}
                style={[
                  styles.difficultyButton,
                  selected && styles.selectedDifficulty,
                ]}
                onPress={() => setDifficulty(item)}
              >
                <Text
                  style={[
                    styles.difficultyText,
                    selected && styles.selectedText,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.adaptiveInfo}>
          <Text style={styles.adaptiveTitle}>
            ✨ Adaptive difficulty
          </Text>
          <Text style={styles.adaptiveDescription}>
            The AI creates questions across difficulty levels. The
            app's adaptive practice flow will adjust question
            difficulty based on your answers in a later checkpoint.
          </Text>
        </View>

        <Text style={styles.label}>Question types</Text>

        <Text style={styles.helper}>
          Select one or more types for your assessment.
        </Text>

        {QUESTION_TYPES.map((item) => {
          const selected = selectedTypes.includes(item.value);

          return (
            <TouchableOpacity
              key={item.value}
              style={[
                styles.typeCard,
                selected && styles.selectedTypeCard,
              ]}
              onPress={() => toggleType(item.value)}
              activeOpacity={0.8}
            >
              <View style={styles.typeCheck}>
                <Text style={styles.typeCheckText}>
                  {selected ? "✓" : ""}
                </Text>
              </View>

              <View style={styles.typeInfo}>
                <Text style={styles.typeTitle}>{item.label}</Text>
                <Text style={styles.typeDescription}>
                  {item.description}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}

        <TouchableOpacity
          style={[
            styles.generateButton,
            loading && styles.disabledButton,
          ]}
          onPress={generateAssessment}
          disabled={loading}
          activeOpacity={0.85}
        >
          {loading ? (
            <>
              <ActivityIndicator color="#FFFFFF" />
              <Text style={styles.generateButtonText}>
                Generating with AI...
              </Text>
            </>
          ) : (
            <Text style={styles.generateButtonText}>
              ✨ Generate Assessment
            </Text>
          )}
        </TouchableOpacity>

        <Text style={styles.footerNote}>
          An internet connection is required to generate a new
          assessment. Generated assessments are saved locally.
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
    content: {
      padding: 20,
      paddingTop: 55,
      paddingBottom: 40,
    },
    backButton: {
      alignSelf: "flex-start",
      paddingVertical: 8,
      marginBottom: 22,
    },
    backText: {
      color: colors.primary,
      fontWeight: "800",
      fontSize: 13,
    },
    eyebrow: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 1.3,
      marginBottom: 7,
    },
    title: {
      color: colors.text,
      fontSize: 27,
      fontWeight: "900",
    },
    subtitle: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 19,
      marginTop: 7,
      marginBottom: 25,
    },
    label: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "800",
      marginBottom: 9,
      marginTop: 17,
    },
    helper: {
      color: colors.textSecondary,
      fontSize: 11,
      lineHeight: 17,
      marginBottom: 9,
    },
    kindRow: {
      flexDirection: "row",
      gap: 12,
    },
    kindButton: {
      flex: 1,
      minHeight: 83,
      backgroundColor: colors.surface,
      borderRadius: 15,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
    },
    selectedKind: {
      borderColor: colors.primary,
      backgroundColor: colors.surfaceSecondary,
    },
    kindEmoji: {
      fontSize: 23,
    },
    kindText: {
      color: colors.text,
      fontWeight: "800",
      fontSize: 13,
    },
    selectedText: {
      color: colors.primary,
    },
    input: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 13,
      paddingHorizontal: 14,
      paddingVertical: 13,
      color: colors.text,
      fontSize: 13,
    },
    multiline: {
      minHeight: 125,
      paddingTop: 13,
    },
    difficultyRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
    },
    difficultyButton: {
      borderRadius: 11,
      paddingHorizontal: 13,
      paddingVertical: 10,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    selectedDifficulty: {
      backgroundColor: colors.surfaceSecondary,
      borderColor: colors.primary,
    },
    difficultyText: {
      color: colors.text,
      fontSize: 11,
      fontWeight: "800",
    },
    adaptiveInfo: {
      backgroundColor: colors.surfaceSecondary,
      borderRadius: 13,
      padding: 13,
      marginTop: 13,
    },
    adaptiveTitle: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "900",
      marginBottom: 5,
    },
    adaptiveDescription: {
      color: colors.textSecondary,
      fontSize: 11,
      lineHeight: 17,
    },
    typeCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 13,
      marginBottom: 9,
    },
    selectedTypeCard: {
      borderColor: colors.primary,
      backgroundColor: colors.surfaceSecondary,
    },
    typeCheck: {
      width: 22,
      height: 22,
      borderRadius: 7,
      borderWidth: 1.5,
      borderColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    typeCheckText: {
      color: colors.primary,
      fontSize: 14,
      fontWeight: "900",
    },
    typeInfo: {
      flex: 1,
    },
    typeTitle: {
      color: colors.text,
      fontSize: 12,
      fontWeight: "800",
    },
    typeDescription: {
      color: colors.textSecondary,
      fontSize: 10,
      marginTop: 3,
    },
    generateButton: {
      minHeight: 52,
      backgroundColor: colors.primary,
      borderRadius: 14,
      marginTop: 25,
      alignItems: "center",
      justifyContent: "center",
      flexDirection: "row",
      gap: 10,
    },
    disabledButton: {
      opacity: 0.65,
    },
    generateButtonText: {
      color: "#FFFFFF",
      fontSize: 13,
      fontWeight: "900",
    },
    footerNote: {
      color: colors.textMuted,
      fontSize: 10,
      lineHeight: 16,
      textAlign: "center",
      marginTop: 13,
    },
  });
}
