
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { useAppTheme } from "../services/ThemeContext";
import {
    getAssessmentSubmissions,
    getSavedAssessments,
    parseAssessment,
    type AssessmentSubmission,
    type SavedAssessment,
} from "../services/assessmentStorage";

type HistoryQuestion = {
  id: string;
  prompt: string;
  type: string;
  options?: string[];
  points?: number;
};

type HistoryAssessment = {
  title: string;
  course: string;
  topic: string;
  kind: "quiz" | "assignment";
  items: HistoryQuestion[];
};

type HistoryResult = {
  score?: number;
  maxScore?: number;
  feedback?: string;
  strengths?: string[];
  improvements?: string[];
  correctedAnswer?: string;
};

type HistoryEntry = {
  saved: SavedAssessment;
  submission: AssessmentSubmission;
  assessment: HistoryAssessment;
};

type FilterType = "all" | "graded" | "pending" | "in_progress";

function parseJson<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

function formatDate(value?: string | null) {
  if (!value) return "Not submitted";

  const date = new Date(
    value.includes("T") ? value : value.replace(" ", "T") + "Z"
  );

  if (Number.isNaN(date.getTime())) return value;

  return date.toLocaleString();
}

export default function AssessmentHistoryScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const colors = theme.colors;
  const styles = createStyles(colors);

  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);

      const savedAssessments = await getSavedAssessments();

      const groups = await Promise.all(
        savedAssessments.map(async (saved) => {
          const submissions = await getAssessmentSubmissions(saved.id);

          const assessment = parseAssessment<HistoryAssessment>(saved);

          return submissions.map((submission) => ({
            saved,
            submission,
            assessment,
          }));
        })
      );

      const allEntries = groups
        .flat()
        .sort((a, b) => {
          const dateA = new Date(
            a.submission.submitted_at ||
              a.submission.updated_at ||
              a.saved.created_at
          ).getTime();

          const dateB = new Date(
            b.submission.submitted_at ||
              b.submission.updated_at ||
              b.saved.created_at
          ).getTime();

          return dateB - dateA;
        });

      setEntries(allEntries);
    } catch (error) {
      console.error("Unable to load assessment history:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [loadHistory])
  );

  const filteredEntries = entries.filter((entry) => {
    if (filter === "all") return true;
    return entry.submission.status === filter;
  });

  const completedCount = entries.filter(
    (entry) => entry.submission.status === "graded"
  ).length;

  const pendingCount = entries.filter(
    (entry) => entry.submission.status === "pending"
  ).length;

  function getStatusLabel(status: string) {
    switch (status) {
      case "graded":
        return "Completed";
      case "pending":
        return "Pending grading";
      default:
        return "In progress";
    }
  }

  function getPercentage(score?: number | null, max?: number | null) {
    if (!max || max <= 0 || score === null || score === undefined) {
      return null;
    }

    return Math.round((score / max) * 100);
  }

  function renderReview(entry: HistoryEntry) {
    const answers = parseJson<Record<string, unknown>>(
      entry.submission.answers_json,
      {}
    );

    const results = parseJson<Record<string, HistoryResult>>(
      entry.submission.results_json,
      {}
    );

    return (
      <View style={styles.review}>
        {entry.assessment.items.map((question, index) => {
          const answer = answers[question.id];
          const result = results[question.id];

          let answerText = "No answer";

          if (answer !== undefined && answer !== null) {
            if (
              question.type === "mcq" &&
              Array.isArray(question.options)
            ) {
              const selectedIndex = Number(answer);
              answerText =
                question.options[selectedIndex] ??
                "Invalid selected option";
            } else {
              answerText = String(answer);
            }
          }

          return (
            <View key={question.id || index} style={styles.reviewQuestion}>
              <Text style={styles.reviewQuestionTitle}>
                Question {index + 1}
              </Text>

              <Text style={styles.reviewPrompt}>
                {question.prompt}
              </Text>

              <Text style={styles.reviewLabel}>Your answer</Text>
              <Text style={styles.reviewAnswer}>{answerText}</Text>

              {result ? (
                <View style={styles.feedback}>
                  <Text style={styles.feedbackScore}>
                    {result.score ?? 0} / {result.maxScore ?? question.points ?? 0} marks
                  </Text>

                  {!!result.feedback && (
                    <Text style={styles.feedbackText}>
                      {result.feedback}
                    </Text>
                  )}

                  {!!result.strengths?.length && (
                    <>
                      <Text style={styles.feedbackHeading}>Strengths</Text>
                      {result.strengths.map((item, i) => (
                        <Text key={i} style={styles.feedbackText}>
                          • {item}
                        </Text>
                      ))}
                    </>
                  )}

                  {!!result.improvements?.length && (
                    <>
                      <Text style={styles.feedbackHeading}>
                        Areas to improve
                      </Text>
                      {result.improvements.map((item, i) => (
                        <Text key={i} style={styles.feedbackText}>
                          • {item}
                        </Text>
                      ))}
                    </>
                  )}

                  {!!result.correctedAnswer && (
                    <>
                      <Text style={styles.feedbackHeading}>
                        Suggested answer
                      </Text>
                      <Text style={styles.feedbackText}>
                        {result.correctedAnswer}
                      </Text>
                    </>
                  )}
                </View>
              ) : (
                <Text style={styles.pendingText}>
                  No evaluation is available for this question yet.
                </Text>
              )}
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>‹ Back to Practice</Text>
        </TouchableOpacity>

        <Text style={styles.eyebrow}>YOUR LEARNING JOURNEY</Text>
        <Text style={styles.title}>Assessment History</Text>
        <Text style={styles.subtitle}>
          Review your previous attempts, marks and AI feedback.
        </Text>

        <View style={styles.summaryRow}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{entries.length}</Text>
            <Text style={styles.summaryLabel}>Total attempts</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{completedCount}</Text>
            <Text style={styles.summaryLabel}>Completed</Text>
          </View>

          <View style={styles.summaryCard}>
            <Text style={styles.summaryNumber}>{pendingCount}</Text>
            <Text style={styles.summaryLabel}>Pending</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Your attempts</Text>

        <View style={styles.filters}>
          {(
            [
              ["all", "All"],
              ["graded", "Completed"],
              ["pending", "Pending"],
              ["in_progress", "In progress"],
            ] as [FilterType, string][]
          ).map(([value, label]) => (
            <TouchableOpacity
              key={value}
              style={[
                styles.filterButton,
                filter === value && styles.activeFilter,
              ]}
              onPress={() => setFilter(value)}
            >
              <Text
                style={[
                  styles.filterText,
                  filter === value && styles.activeFilterText,
                ]}
              >
                {label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color={colors.primary}
            style={{ marginTop: 35 }}
          />
        ) : filteredEntries.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>📚</Text>
            <Text style={styles.emptyTitle}>No attempts found</Text>
            <Text style={styles.emptyText}>
              Your submitted and ongoing AI assessments will appear here.
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => router.push("/assessment-library" as any)}
            >
              <Text style={styles.primaryButtonText}>
                View My Assessments
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredEntries.map((entry) => {
            const submission = entry.submission;
            const percentage = getPercentage(
              submission.score,
              submission.max_score
            );
            const expanded = expandedId === submission.id;

            return (
              <View key={submission.id} style={styles.attemptCard}>
                <View style={styles.cardTop}>
                  <View style={styles.cardTitleArea}>
                    <Text style={styles.kind}>
                      {entry.assessment.kind === "quiz"
                        ? "AI QUIZ"
                        : "AI ASSIGNMENT"}
                    </Text>

                    <Text style={styles.cardTitle}>
                      {entry.assessment.title}
                    </Text>

                    <Text style={styles.course}>
                      {entry.assessment.course} · {entry.assessment.topic}
                    </Text>
                  </View>

                  <Text style={styles.cardEmoji}>
                    {entry.assessment.kind === "quiz" ? "📝" : "📘"}
                  </Text>
                </View>

                <View style={styles.statusRow}>
                  <Text
                    style={[
                      styles.status,
                      submission.status === "graded"
                        ? styles.completedStatus
                        : styles.pendingStatus,
                    ]}
                  >
                    {getStatusLabel(submission.status)}
                  </Text>

                  {percentage !== null ? (
                    <Text style={styles.score}>
                      {submission.score} / {submission.max_score} · {percentage}%
                    </Text>
                  ) : (
                    <Text style={styles.noScore}>Score unavailable</Text>
                  )}
                </View>

                <Text style={styles.date}>
                  Submitted: {formatDate(submission.submitted_at)}
                </Text>

                {submission.status !== "graded" && (
                  <TouchableOpacity
                    style={styles.resumeButton}
                    onPress={() =>
                      router.push({
                        pathname: "/assessment/[id]/take",
                        params: { id: entry.saved.id },
                      } as any)
                    }
                  >
                    <Text style={styles.resumeText}>
                      Resume assessment ›
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={styles.reviewButton}
                  onPress={() =>
                    setExpandedId(expanded ? null : submission.id)
                  }
                >
                  <Text style={styles.reviewButtonText}>
                    {expanded ? "Hide review" : "Review answers and feedback"}
                  </Text>
                  <Text style={styles.reviewArrow}>
                    {expanded ? "⌃" : "⌄"}
                  </Text>
                </TouchableOpacity>

                {expanded ? renderReview(entry) : null}
              </View>
            );
          })
        )}

        <View style={{ height: 35 }} />
      </ScrollView>
    </View>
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
      padding: 19,
      paddingTop: 48,
      paddingBottom: 30,
    },
    backButton: {
      alignSelf: "flex-start",
      marginBottom: 22,
    },
    backText: {
      color: colors.primary,
      fontSize: 13,
      fontWeight: "800",
    },
    eyebrow: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 1.2,
    },
    title: {
      color: colors.text,
      fontSize: 26,
      fontWeight: "900",
      marginTop: 7,
    },
    subtitle: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 19,
      marginTop: 6,
      marginBottom: 20,
    },
    summaryRow: {
      flexDirection: "row",
      gap: 9,
      marginBottom: 25,
    },
    summaryCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      padding: 12,
    },
    summaryNumber: {
      color: colors.primary,
      fontSize: 22,
      fontWeight: "900",
    },
    summaryLabel: {
      color: colors.textSecondary,
      fontSize: 9,
      marginTop: 4,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: "900",
      marginBottom: 12,
    },
    filters: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 7,
      marginBottom: 15,
    },
    filterButton: {
      paddingHorizontal: 12,
      paddingVertical: 9,
      borderRadius: 20,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    activeFilter: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    filterText: {
      color: colors.textSecondary,
      fontSize: 10,
      fontWeight: "800",
    },
    activeFilterText: {
      color: "#FFFFFF",
    },
    attemptCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 17,
      padding: 15,
      marginBottom: 12,
    },
    cardTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "flex-start",
    },
    cardTitleArea: {
      flex: 1,
      marginRight: 10,
    },
    kind: {
      color: colors.primary,
      fontSize: 9,
      fontWeight: "900",
      letterSpacing: 1,
    },
    cardTitle: {
      color: colors.text,
      fontSize: 15,
      fontWeight: "900",
      marginTop: 6,
    },
    course: {
      color: colors.textSecondary,
      fontSize: 10,
      marginTop: 5,
    },
    cardEmoji: {
      fontSize: 25,
    },
    statusRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 15,
    },
    status: {
      fontSize: 10,
      fontWeight: "900",
    },
    completedStatus: {
      color: colors.success,
    },
    pendingStatus: {
      color: colors.warning,
    },
    score: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "900",
    },
    noScore: {
      color: colors.textSecondary,
      fontSize: 10,
    },
    date: {
      color: colors.textSecondary,
      fontSize: 10,
      marginTop: 9,
    },
    resumeButton: {
      alignSelf: "flex-start",
      marginTop: 12,
      paddingVertical: 7,
    },
    resumeText: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: "900",
    },
    reviewButton: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      borderTopWidth: 1,
      borderTopColor: colors.border,
      marginTop: 12,
      paddingTop: 12,
    },
    reviewButtonText: {
      color: colors.text,
      fontSize: 11,
      fontWeight: "800",
    },
    reviewArrow: {
      color: colors.primary,
      fontSize: 19,
      fontWeight: "900",
    },
    review: {
      marginTop: 12,
    },
    reviewQuestion: {
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: 13,
      paddingBottom: 8,
    },
    reviewQuestionTitle: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "900",
    },
    reviewPrompt: {
      color: colors.text,
      fontSize: 12,
      fontWeight: "700",
      lineHeight: 19,
      marginTop: 7,
    },
    reviewLabel: {
      color: colors.textSecondary,
      fontSize: 10,
      fontWeight: "900",
      marginTop: 10,
    },
    reviewAnswer: {
      color: colors.text,
      fontSize: 11,
      lineHeight: 18,
      marginTop: 4,
    },
    feedback: {
      backgroundColor: colors.surfaceSecondary,
      borderRadius: 11,
      padding: 11,
      marginTop: 10,
    },
    feedbackScore: {
      color: colors.success,
      fontSize: 12,
      fontWeight: "900",
    },
    feedbackText: {
      color: colors.text,
      fontSize: 10,
      lineHeight: 17,
      marginTop: 6,
    },
    feedbackHeading: {
      color: colors.text,
      fontSize: 10,
      fontWeight: "900",
      marginTop: 10,
    },
    pendingText: {
      color: colors.warning,
      fontSize: 10,
      marginTop: 9,
    },
    emptyCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 17,
      padding: 22,
      alignItems: "center",
      marginTop: 8,
    },
    emptyEmoji: {
      fontSize: 34,
    },
    emptyTitle: {
      color: colors.text,
      fontSize: 15,
      fontWeight: "900",
      marginTop: 10,
    },
    emptyText: {
      color: colors.textSecondary,
      fontSize: 11,
      lineHeight: 18,
      textAlign: "center",
      marginTop: 7,
    },
    primaryButton: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingHorizontal: 17,
      paddingVertical: 12,
      marginTop: 15,
    },
    primaryButtonText: {
      color: "#FFFFFF",
      fontSize: 11,
      fontWeight: "900",
    },
  });
}
