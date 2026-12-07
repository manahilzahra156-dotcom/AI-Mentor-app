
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

import { useAppTheme } from "../../services/ThemeContext";
import {
  getLearningStats,
  getRecentQuizAttempts,
  getTopicPerformance,
  type LearningStats,
  type QuizAttempt,
  type TopicPerformance,
} from "../../services/database";

export default function PracticeScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const colors = theme.colors;
  const styles = createStyles(colors);

  const [stats, setStats] = useState<LearningStats | null>(null);
  const [topics, setTopics] = useState<TopicPerformance[]>([]);
  const [recent, setRecent] = useState<QuizAttempt[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setLoading(true);

      const [nextStats, nextTopics, nextRecent] = await Promise.all([
        getLearningStats(),
        getTopicPerformance(),
        getRecentQuizAttempts(5),
      ]);

      setStats(nextStats);
      setTopics(nextTopics);
      setRecent(nextRecent);
    } catch (error) {
      console.error("Failed to load practice data:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const weakTopics = [...topics]
    .filter((topic) => topic.attempts > 0)
    .sort((a, b) => (a.mastery ?? 0) - (b.mastery ?? 0))
    .slice(0, 3);

  function startQuiz(
    mode: "quick" | "custom" | "exam",
    topicId?: number
  ) {
    router.push({
      pathname: "/quiz",
      params: {
        mode,
        ...(topicId ? { topicId: String(topicId) } : {}),
      },
    } as any);
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>GROW YOUR SKILLS</Text>
            <Text style={styles.title}>Practice 📝</Text>
            <Text style={styles.subtitle}>
              Improve through active learning
            </Text>
          </View>

          <Text style={styles.headerEmoji}>🎯</Text>
        </View>

        {/* Practice Summary */}
        <View style={styles.banner}>
          <Text style={styles.bannerLabel}>YOUR PRACTICE SUMMARY</Text>
          <Text style={styles.bannerTitle}>Every question counts</Text>

          <Text style={styles.bannerSubtitle}>
            {stats?.questionsAnswered ?? 0} questions answered ·{" "}
            {stats?.quizzesTaken ?? 0} quizzes completed
          </Text>

          <View style={styles.bannerTrack}>
            <View
              style={[
                styles.bannerFill,
                { width: `${stats?.averageScore ?? 0}%` },
              ]}
            />
          </View>

          <Text style={styles.bannerFoot}>
            Average quiz score: {stats?.averageScore ?? 0}%
          </Text>
        </View>

        {/* Practice Modes */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Practice Modes</Text>
            <Text style={styles.sectionSubtitle}>
              Choose a learning challenge
            </Text>
          </View>
        </View>

        <View style={styles.modeRow}>
          <TouchableOpacity
            style={styles.modeCard}
            onPress={() => startQuiz("quick")}
            activeOpacity={0.8}
          >
            <Text style={styles.modeEmoji}>⚡</Text>
            <Text style={styles.modeTitle}>Quick Quiz</Text>
            <Text style={styles.modeDescription}>
              5 random questions
            </Text>
            <Text style={styles.start}>Start ›</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.modeCard}
            onPress={() => startQuiz("custom")}
            activeOpacity={0.8}
          >
            <Text style={styles.modeEmoji}>📋</Text>
            <Text style={styles.modeTitle}>Custom Quiz</Text>
            <Text style={styles.modeDescription}>
              Choose a topic
            </Text>
            <Text style={styles.start}>Start ›</Text>
          </TouchableOpacity>
        </View>

        {/* Exam Mode */}
        <TouchableOpacity
          style={styles.examCard}
          onPress={() => startQuiz("exam")}
          activeOpacity={0.8}
        >
          <Text style={styles.examEmoji}>🎓</Text>

          <View style={styles.examInfo}>
            <Text style={styles.examTitle}>Exam Mode</Text>
            <Text style={styles.examDescription}>
              10 questions with a 10-minute time limit
            </Text>
          </View>

          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        {/* My Assessments */}
        <TouchableOpacity
          style={styles.libraryCard}
          onPress={() => router.push("/assessment-library" as any)}
          activeOpacity={0.8}
        >
          <Text style={styles.libraryEmoji}>📚</Text>

          <View style={styles.libraryInfo}>
            <Text style={styles.libraryTitle}>My Assessments</Text>
            <Text style={styles.libraryDescription}>
              View your saved AI quizzes and assignments
            </Text>
          </View>

          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>
        {/* Assessment History */}
<TouchableOpacity
  style={styles.libraryCard}
  onPress={() => router.push("/assessment-history" as any)}
  activeOpacity={0.8}
>
  <Text style={styles.libraryEmoji}>📊</Text>

  <View style={styles.libraryInfo}>
    <Text style={styles.libraryTitle}>Assessment History</Text>
    <Text style={styles.libraryDescription}>
      Review previous attempts, scores and AI feedback
    </Text>
  </View>

  <Text style={styles.arrow}>›</Text>
</TouchableOpacity>

{/* Assessment Analytics */}
<TouchableOpacity
  style={styles.libraryCard}
  onPress={() => router.push("/assessment-analytics" as any)}
  activeOpacity={0.8}
>
  <Text style={styles.libraryEmoji}>📊</Text>

  <View style={styles.libraryInfo}>
    <Text style={styles.libraryTitle}>
      Assessment Analytics
    </Text>

    <Text style={styles.libraryDescription}>
      Track scores, performance and weak topics
    </Text>
  </View>

  <Text style={styles.arrow}>›</Text>
</TouchableOpacity>

{/* AI Study Recommendations */}
<TouchableOpacity
  style={styles.libraryCard}
  onPress={() => router.push("/study-recommendations" as any)}
  activeOpacity={0.8}
>
  <Text style={styles.libraryEmoji}>🧠</Text>

  <View style={styles.libraryInfo}>
    <Text style={styles.libraryTitle}>
      AI Study Recommendations
    </Text>

    <Text style={styles.libraryDescription}>
      Get personalized lessons, revision priorities and an AI study plan
    </Text>
  </View>

  <Text style={styles.arrow}>›</Text>
</TouchableOpacity>



        {/* AI Assessments */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>AI Assessments</Text>
            <Text style={styles.sectionSubtitle}>
              Create personalized quizzes and assignments
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.aiAssessmentCard}
          onPress={() => router.push("/assessment-create" as any)}
          activeOpacity={0.85}
        >
          <View style={styles.aiIcon}>
            <Text style={styles.aiEmoji}>✨</Text>
          </View>

          <View style={styles.aiAssessmentInfo}>
            <Text style={styles.aiAssessmentTitle}>
              Create AI Assessment
            </Text>

            <Text style={styles.aiAssessmentDescription}>
              Generate quizzes and assignments with MCQ, written,
              coding and scenario-based questions.
            </Text>

            <Text style={styles.aiAssessmentAction}>
              Create assessment ›
            </Text>
          </View>
        </TouchableOpacity>

        {/* Topics to Improve */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Topics to Improve</Text>
            <Text style={styles.sectionSubtitle}>
              Based on your saved quiz results
            </Text>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : weakTopics.length ? (
          weakTopics.map((topic) => (
            <View key={topic.id} style={styles.topicCard}>
              <View style={styles.topicInfo}>
                <Text style={styles.topicTitle}>{topic.title}</Text>

                <Text style={styles.topicSubtitle}>
                  {topic.attempts} quiz attempt
                  {topic.attempts === 1 ? "" : "s"}
                </Text>

                <View style={styles.track}>
                  <View
                    style={[
                      styles.fill,
                      {
                        width: `${topic.mastery ?? 0}%`,
                        backgroundColor:
                          (topic.mastery ?? 0) < 50
                            ? colors.danger
                            : colors.warning,
                      },
                    ]}
                  />
                </View>
              </View>

              <View style={styles.topicRight}>
                <Text style={styles.mastery}>
                  {topic.mastery ?? 0}%
                </Text>

                <TouchableOpacity
                  style={styles.practiceButton}
                  onPress={() => startQuiz("custom", topic.id)}
                >
                  <Text style={styles.practiceButtonText}>
                    Practice
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.empty}>
            Complete a quiz to see topic-specific recommendations here.
          </Text>
        )}

        {/* Recent Performance */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Recent Performance</Text>
            <Text style={styles.sectionSubtitle}>
              Your latest saved quiz attempts
            </Text>
          </View>
        </View>

        {recent.length ? (
          recent.map((attempt) => {
            const percent = attempt.total_questions
              ? Math.round(
                  (attempt.score / attempt.total_questions) * 100
                )
              : 0;

            return (
              <View key={attempt.id} style={styles.recentCard}>
                <View>
                  <Text style={styles.recentTitle}>
                    {attempt.topic_id
                      ? topics.find(
                          (topic) => topic.id === attempt.topic_id
                        )?.title ?? "Topic quiz"
                      : "General quiz"}
                  </Text>

                  <Text style={styles.recentDate}>
                    {new Date(
                      attempt.attempted_at.replace(" ", "T") + "Z"
                    ).toLocaleDateString()}
                  </Text>
                </View>

                <Text style={styles.recentScore}>{percent}%</Text>
              </View>
            );
          })
        ) : (
          <Text style={styles.empty}>
            Your completed quizzes will appear here.
          </Text>
        )}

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
      paddingTop: 55,
      paddingBottom: 30,
    },
    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 22,
    },
    eyebrow: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 1.3,
      marginBottom: 6,
    },
    title: {
      color: colors.text,
      fontSize: 28,
      fontWeight: "900",
    },
    subtitle: {
      color: colors.textSecondary,
      fontSize: 13,
      marginTop: 5,
    },
    headerEmoji: {
      fontSize: 35,
    },
    banner: {
      backgroundColor: colors.primaryDark,
      borderRadius: 20,
      padding: 19,
      marginBottom: 26,
    },
    bannerLabel: {
      color: "#E9DDFF",
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 1,
    },
    bannerTitle: {
      color: "#FFFFFF",
      fontSize: 19,
      fontWeight: "900",
      marginTop: 7,
    },
    bannerSubtitle: {
      color: "#E9DDFF",
      fontSize: 11,
      marginTop: 7,
      marginBottom: 14,
    },
    bannerTrack: {
      height: 7,
      backgroundColor: "#66518F",
      borderRadius: 10,
      overflow: "hidden",
    },
    bannerFill: {
      height: "100%",
      backgroundColor: "#D8C6FF",
    },
    bannerFoot: {
      color: "#E9DDFF",
      fontSize: 10,
      marginTop: 7,
    },
    sectionHeader: {
      marginBottom: 12,
      marginTop: 5,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: "800",
    },
    sectionSubtitle: {
      color: colors.textSecondary,
      fontSize: 11,
      marginTop: 4,
    },
    modeRow: {
      flexDirection: "row",
      gap: 12,
      marginBottom: 13,
    },
    modeCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 17,
      padding: 15,
      borderWidth: 1,
      borderColor: colors.border,
    },
    modeEmoji: {
      fontSize: 26,
      marginBottom: 10,
    },
    modeTitle: {
      color: colors.text,
      fontWeight: "800",
      fontSize: 13,
    },
    modeDescription: {
      color: colors.textSecondary,
      fontSize: 10,
      marginTop: 5,
    },
    start: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: "900",
      marginTop: 13,
    },
    examCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 17,
      padding: 15,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 12,
    },
    examEmoji: {
      fontSize: 27,
      marginRight: 13,
    },
    examInfo: {
      flex: 1,
    },
    examTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "800",
    },
    examDescription: {
      color: colors.textSecondary,
      fontSize: 10,
      marginTop: 5,
    },
    arrow: {
      color: colors.textMuted,
      fontSize: 25,
    },
    libraryCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 17,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 23,
    },
    libraryEmoji: {
      fontSize: 27,
      marginRight: 13,
    },
    libraryInfo: {
      flex: 1,
    },
    libraryTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "800",
    },
    libraryDescription: {
      color: colors.textSecondary,
      fontSize: 10,
      marginTop: 5,
    },
    aiAssessmentCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 18,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.primary,
      marginBottom: 23,
    },
    aiIcon: {
      width: 49,
      height: 49,
      borderRadius: 15,
      backgroundColor: colors.surfaceSecondary,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 13,
    },
    aiEmoji: {
      fontSize: 25,
    },
    aiAssessmentInfo: {
      flex: 1,
    },
    aiAssessmentTitle: {
      color: colors.text,
      fontWeight: "900",
      fontSize: 14,
    },
    aiAssessmentDescription: {
      color: colors.textSecondary,
      fontSize: 11,
      lineHeight: 17,
      marginTop: 5,
    },
    aiAssessmentAction: {
      color: colors.primary,
      fontWeight: "900",
      fontSize: 11,
      marginTop: 10,
    },
    topicCard: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 13,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 10,
    },
    topicInfo: {
      flex: 1,
      marginRight: 10,
    },
    topicTitle: {
      color: colors.text,
      fontSize: 12,
      fontWeight: "800",
    },
    topicSubtitle: {
      color: colors.textSecondary,
      fontSize: 10,
      marginTop: 4,
      marginBottom: 8,
    },
    track: {
      height: 6,
      backgroundColor: colors.surfaceSecondary,
      borderRadius: 10,
      overflow: "hidden",
    },
    fill: {
      height: "100%",
      borderRadius: 10,
    },
    topicRight: {
      alignItems: "flex-end",
    },
    mastery: {
      color: colors.primary,
      fontSize: 13,
      fontWeight: "900",
      marginBottom: 7,
    },
    practiceButton: {
      backgroundColor: colors.primary,
      borderRadius: 9,
      paddingHorizontal: 10,
      paddingVertical: 7,
    },
    practiceButtonText: {
      color: "#FFFFFF",
      fontSize: 10,
      fontWeight: "800",
    },
    empty: {
      color: colors.textSecondary,
      fontSize: 12,
      textAlign: "center",
      padding: 18,
    },
    recentCard: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      padding: 14,
      marginBottom: 8,
    },
    recentTitle: {
      color: colors.text,
      fontWeight: "800",
      fontSize: 12,
    },
    recentDate: {
      color: colors.textSecondary,
      fontSize: 10,
      marginTop: 4,
    },
    recentScore: {
      color: colors.success,
      fontWeight: "900",
      fontSize: 16,
    },
  });
}
