
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { useAppTheme } from "../../services/ThemeContext";
import {
    getAssessmentSubmissions,
    getSavedAssessmentById,
    parseAssessment,
    type SavedAssessment,
} from "../../services/assessmentStorage";

type AssessmentItem = {
  id: string;
  type: string;
  prompt: string;
  difficulty: string;
  points: number;
  options?: string[];
};

type AssessmentData = {
  kind: "quiz" | "assignment";
  title: string;
  instructions?: string;
  course: string;
  topic: string;
  totalMarks?: number;
  items: AssessmentItem[];
};

export default function AssessmentDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { theme } = useAppTheme();
  const colors = theme.colors;
  const styles = createStyles(colors);

  const [saved, setSaved] = useState<SavedAssessment | null>(null);
  const [assessment, setAssessment] = useState<AssessmentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [hasDraft, setHasDraft] = useState(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setLoading(true);
        setError("");

        if (!id) {
          throw new Error("Assessment ID is missing.");
        }

        const result = await getSavedAssessmentById(String(id));

        if (!result) {
          throw new Error("This assessment could not be found.");
        }

        const parsed = parseAssessment<AssessmentData>(result);

        if (!Array.isArray(parsed.items)) {
          throw new Error("This assessment has no valid questions.");
        }

        const submissions = await getAssessmentSubmissions(result.id);
        const latest = submissions[0];

        if (active) {
          setSaved(result);
          setAssessment(parsed);
          setHasDraft(
            latest?.status === "in_progress" ||
            latest?.status === "pending"
          );
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to open this assessment."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Loading assessment...</Text>
      </View>
    );
  }

  if (!assessment || !saved || error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorEmoji}>⚠️</Text>
        <Text style={styles.errorTitle}>
          Unable to open assessment
        </Text>
        <Text style={styles.errorText}>
          {error || "The saved assessment is unavailable."}
        </Text>

        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.back()}
        >
          <Text style={styles.primaryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const items = assessment.items;

  const totalMarks =
    assessment.totalMarks ??
    items.reduce(
      (sum, item) => sum + (Number(item.points) || 0),
      0
    );

  function typeLabel(type: string) {
    switch (type) {
      case "mcq":
        return "MULTIPLE CHOICE";
      case "short_answer":
        return "SHORT ANSWER";
      case "code":
        return "CODING TASK";
      case "scenario":
        return "SCENARIO";
      default:
        return type.replace(/_/g, " ").toUpperCase();
    }
  }

  function startAssessment() {
    router.push({
      pathname: "/assessment/[id]/take",
      params: { id: saved!.id },
    } as any);
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>‹ My Assessments</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Text style={styles.kind}>
            {assessment.kind === "quiz"
              ? "AI QUIZ"
              : "AI ASSIGNMENT"}
          </Text>

          <Text style={styles.title}>{assessment.title}</Text>

          <Text style={styles.subtitle}>
            {assessment.course} · {assessment.topic}
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{items.length}</Text>
            <Text style={styles.statLabel}>
              {assessment.kind === "quiz" ? "Questions" : "Tasks"}
            </Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statValue}>{totalMarks}</Text>
            <Text style={styles.statLabel}>Total marks</Text>
          </View>

          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {saved.difficulty.toUpperCase()}
            </Text>
            <Text style={styles.statLabel}>Difficulty</Text>
          </View>
        </View>

        {assessment.instructions ? (
          <View style={styles.instructionsCard}>
            <Text style={styles.sectionTitle}>Instructions</Text>
            <Text style={styles.instructionsText}>
              {assessment.instructions}
            </Text>
          </View>
        ) : null}

        <View style={styles.questionsHeader}>
          <Text style={styles.sectionTitle}>
            {assessment.kind === "quiz"
              ? "Questions"
              : "Assignment Tasks"}
          </Text>
          <Text style={styles.questionCount}>
            {items.length} items
          </Text>
        </View>

        {items.map((item, index) => (
          <View
            key={item.id || String(index)}
            style={styles.questionCard}
          >
            <View style={styles.questionTop}>
              <Text style={styles.questionNumber}>
                {assessment.kind === "quiz" ? "QUESTION" : "TASK"}{" "}
                {index + 1}
              </Text>

              <Text style={styles.points}>
                {item.points} marks
              </Text>
            </View>

            <View style={styles.tags}>
              <Text style={styles.typeTag}>
                {typeLabel(item.type)}
              </Text>
              <Text style={styles.difficultyTag}>
                {item.difficulty.toUpperCase()}
              </Text>
            </View>

            <Text style={styles.prompt}>{item.prompt}</Text>

            {item.type === "mcq" &&
            Array.isArray(item.options) ? (
              <View style={styles.options}>
                {item.options.map((option, optionIndex) => (
                  <View
                    key={optionIndex}
                    style={styles.option}
                  >
                    <Text style={styles.optionLetter}>
                      {String.fromCharCode(65 + optionIndex)}
                    </Text>
                    <Text style={styles.optionText}>
                      {option}
                    </Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        ))}

        <View style={styles.notice}>
          <Text style={styles.noticeTitle}>
            🔒 Answer guide protected
          </Text>
          <Text style={styles.noticeText}>
            Correct answers, model solutions and marking rubrics
            remain hidden while you complete this assessment.
          </Text>
        </View>

        <TouchableOpacity
          style={styles.startButton}
          onPress={startAssessment}
          activeOpacity={0.85}
        >
          <Text style={styles.startButtonText}>
            {hasDraft ? "▶ Resume Assessment" : "▶ Start Assessment"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.secondaryButton}
          onPress={() => router.back()}
        >
          <Text style={styles.secondaryButtonText}>
            Back to My Assessments
          </Text>
        </TouchableOpacity>

        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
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
      padding: 20,
      paddingTop: 48,
      paddingBottom: 30,
    },
    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 25,
      backgroundColor: colors.background,
    },
    loadingText: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 12,
    },
    errorEmoji: {
      fontSize: 38,
      marginBottom: 12,
    },
    errorTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: "900",
    },
    errorText: {
      color: colors.textSecondary,
      fontSize: 12,
      textAlign: "center",
      marginTop: 8,
    },
    backButton: {
      alignSelf: "flex-start",
      marginBottom: 20,
    },
    backText: {
      color: colors.primary,
      fontSize: 13,
      fontWeight: "800",
    },
    header: {
      marginBottom: 19,
    },
    kind: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 1.2,
      marginBottom: 8,
    },
    title: {
      color: colors.text,
      fontSize: 25,
      fontWeight: "900",
    },
    subtitle: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 7,
    },
    statsRow: {
      flexDirection: "row",
      gap: 9,
      marginBottom: 17,
    },
    statCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 13,
      padding: 12,
      alignItems: "center",
    },
    statValue: {
      color: colors.primary,
      fontSize: 15,
      fontWeight: "900",
    },
    statLabel: {
      color: colors.textSecondary,
      fontSize: 9,
      marginTop: 5,
    },
    instructionsCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 15,
      padding: 15,
      marginBottom: 23,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: "900",
    },
    instructionsText: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 19,
      marginTop: 9,
    },
    questionsHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
    },
    questionCount: {
      color: colors.textSecondary,
      fontSize: 11,
    },
    questionCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      padding: 15,
      marginBottom: 12,
    },
    questionTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    questionNumber: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 0.7,
    },
    points: {
      color: colors.success,
      fontSize: 11,
      fontWeight: "800",
    },
    tags: {
      flexDirection: "row",
      gap: 7,
      marginTop: 10,
      marginBottom: 12,
    },
    typeTag: {
      color: colors.primary,
      backgroundColor: colors.surfaceSecondary,
      borderRadius: 6,
      paddingHorizontal: 8,
      paddingVertical: 5,
      fontSize: 9,
      fontWeight: "800",
      overflow: "hidden",
    },
    difficultyTag: {
      color: colors.textSecondary,
      backgroundColor: colors.surfaceSecondary,
      borderRadius: 6,
      paddingHorizontal: 8,
      paddingVertical: 5,
      fontSize: 9,
      fontWeight: "800",
      overflow: "hidden",
    },
    prompt: {
      color: colors.text,
      fontSize: 13,
      lineHeight: 21,
      fontWeight: "600",
    },
    options: {
      marginTop: 14,
      gap: 8,
    },
    option: {
      flexDirection: "row",
      alignItems: "flex-start",
      backgroundColor: colors.surfaceSecondary,
      borderRadius: 10,
      padding: 11,
    },
    optionLetter: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: "900",
      marginRight: 10,
    },
    optionText: {
      color: colors.text,
      fontSize: 11,
      flex: 1,
      lineHeight: 17,
    },
    notice: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      padding: 14,
      marginTop: 8,
      marginBottom: 18,
    },
    noticeTitle: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "900",
    },
    noticeText: {
      color: colors.textSecondary,
      fontSize: 11,
      lineHeight: 17,
      marginTop: 6,
    },
    startButton: {
      backgroundColor: colors.primary,
      borderRadius: 13,
      padding: 16,
      alignItems: "center",
      marginBottom: 11,
    },
    startButtonText: {
      color: "#FFFFFF",
      fontSize: 13,
      fontWeight: "900",
    },
    secondaryButton: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 14,
      alignItems: "center",
    },
    secondaryButtonText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "800",
    },
    primaryButton: {
      backgroundColor: colors.primary,
      paddingHorizontal: 20,
      paddingVertical: 12,
      borderRadius: 11,
      marginTop: 18,
    },
    primaryButtonText: {
      color: "#FFFFFF",
      fontSize: 12,
      fontWeight: "800",
    },
  });
}
