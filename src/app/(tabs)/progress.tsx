
import { useFocusEffect } from "expo-router";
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
  getSubjectProgress,
  getTopicPerformance,
  type LearningStats,
  type SubjectProgress,
  type TopicPerformance,
} from "../../services/database";

const subjectIcons: Record<string, string> = {
  Python: "🐍",
  "Mobile Development": "📱",
  "Artificial Intelligence": "🧠",
};

export default function ProgressScreen() {
  const { theme } = useAppTheme();
  const colors = theme.colors;
  const styles = createStyles(colors);

  const [stats, setStats] = useState<LearningStats | null>(null);
  const [subjects, setSubjects] = useState<SubjectProgress[]>([]);
  const [topics, setTopics] = useState<TopicPerformance[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [nextStats, nextSubjects, nextTopics] = await Promise.all([
        getLearningStats(),
        getSubjectProgress(),
        getTopicPerformance(),
      ]);

      setStats(nextStats);
      setSubjects(nextSubjects);
      setTopics(nextTopics);
    } catch (err) {
      console.error("Failed to load progress:", err);
      setError("Unable to load your progress. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  const attemptedTopics = topics.filter(
    (topic) => topic.mastery !== null
  );

  const strongTopics = [...attemptedTopics]
    .filter((topic) => (topic.mastery ?? 0) >= 70)
    .sort((a, b) => (b.mastery ?? 0) - (a.mastery ?? 0))
    .slice(0, 3);

  const weakTopics = [...attemptedTopics]
    .filter((topic) => (topic.mastery ?? 0) < 60)
    .sort((a, b) => (a.mastery ?? 0) - (b.mastery ?? 0))
    .slice(0, 3);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <Text style={styles.eyebrow}>YOUR ACHIEVEMENTS</Text>
        <Text style={styles.title}>Your Progress 📊</Text>
        <Text style={styles.subtitle}>
          Your real learning activity, saved on this device
        </Text>
      </View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.loadingText}>Loading your progress...</Text>
        </View>
      ) : error || !stats ? (
        <View style={styles.errorCard}>
          <Text style={styles.errorEmoji}>⚠️</Text>
          <Text style={styles.errorTitle}>Unable to Load Progress</Text>
          <Text style={styles.errorText}>
            {error || "No progress data available."}
          </Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={load}
            activeOpacity={0.8}
          >
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={styles.masteryCard}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardLabel}>LESSON COMPLETION</Text>
              <Text style={styles.masteryNumber}>
                {stats.completionPercentage}%
              </Text>
              <Text style={styles.masteryText}>
                {stats.completedTopics} of {stats.totalTopics} lessons completed
              </Text>
            </View>

            <View style={styles.progressCircle}>
              <Text style={styles.circleText}>
                {stats.completionPercentage}%
              </Text>
              <Text style={styles.circleLabel}>Complete</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Your Statistics</Text>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statIcon}>🔥</Text>
              <Text style={styles.statNumber}>{stats.currentStreak}</Text>
              <Text style={styles.statLabel}>Day Streak</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statIcon}>📝</Text>
              <Text style={styles.statNumber}>{stats.quizzesTaken}</Text>
              <Text style={styles.statLabel}>Quizzes</Text>
            </View>

            <View style={styles.statCard}>
              <Text style={styles.statIcon}>✓</Text>
              <Text style={styles.statNumber}>{stats.questionsAnswered}</Text>
              <Text style={styles.statLabel}>Questions</Text>
            </View>
          </View>

          <View style={styles.averageCard}>
            <Text style={styles.averageLabel}>AVERAGE QUIZ SCORE</Text>
            <Text style={styles.averageValue}>{stats.averageScore}%</Text>
          </View>

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Subject Progress</Text>
            <Text style={styles.sectionSubtitle}>
              Calculated from completed lessons
            </Text>
          </View>

          {subjects.length > 0 ? (
            subjects.map((subject) => (
              <View key={subject.id} style={styles.subjectCard}>
                <View style={styles.subjectHeader}>
                  <View style={styles.subjectNameRow}>
                    <Text style={styles.subjectEmoji}>
                      {subjectIcons[subject.name] ?? "📘"}
                    </Text>
                    <Text style={styles.subjectName}>{subject.name}</Text>
                  </View>

                  <Text style={styles.subjectPercentage}>
                    {subject.percentage}%
                  </Text>
                </View>

                <View style={styles.progressBackground}>
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${Math.max(
                          0,
                          Math.min(100, subject.percentage)
                        )}%`,
                      },
                    ]}
                  />
                </View>

                <Text style={styles.subjectInfo}>
                  {subject.completed_topics} of {subject.total_topics} topics completed
                </Text>
              </View>
            ))
          ) : (
            <Text style={styles.empty}>
              No subjects available yet. Add a course in Topics.
            </Text>
          )}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Strong Topics 💪</Text>
            <Text style={styles.sectionSubtitle}>
              Topics with quiz mastery of 70% or higher
            </Text>
          </View>

          {strongTopics.length > 0 ? (
            strongTopics.map((topic) => (
              <View key={topic.id} style={styles.topicCard}>
                <Text style={styles.topicName}>{topic.title}</Text>
                <Text style={styles.topicScore}>{topic.mastery}%</Text>
              </View>
            ))
          ) : (
            <Text style={styles.empty}>
              Complete topic quizzes to identify your strongest areas.
            </Text>
          )}

          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Topics to Improve 🎯</Text>
            <Text style={styles.sectionSubtitle}>
              Based on your quiz results
            </Text>
          </View>

          {weakTopics.length > 0 ? (
            weakTopics.map((topic) => (
              <View key={topic.id} style={styles.weakCard}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.weakTopic}>{topic.title}</Text>
                  <Text style={styles.weakInfo}>
                    {topic.attempts} quiz attempt(s)
                  </Text>
                </View>

                <Text style={styles.weakScore}>{topic.mastery}%</Text>
              </View>
            ))
          ) : (
            <Text style={styles.empty}>
              No weak topics identified yet. Take a few quizzes first.
            </Text>
          )}

          <View style={styles.recommendationCard}>
            <Text style={styles.recommendationTitle}>
              🤖 Learning Recommendation
            </Text>

            <Text style={styles.recommendationText}>
              {weakTopics.length > 0
                ? `Spend some time revising ${weakTopics[0].title}. Review its lesson, then take another topic quiz to measure improvement.`
                : stats.completedTopics < stats.totalTopics
                  ? "Continue with an unfinished lesson, then complete a quiz to start building your performance history."
                  : "Great work! Keep taking quizzes to maintain your knowledge and track your performance."}
            </Text>
          </View>
        </>
      )}

      <View style={{ height: 30 }} />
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
      padding: 20,
      paddingTop: 55,
      paddingBottom: 35,
    },

    header: {
      marginBottom: 23,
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
      fontSize: 27,
      fontWeight: "900",
    },

    subtitle: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 6,
    },

    loadingContainer: {
      paddingVertical: 45,
      alignItems: "center",
    },

    loadingText: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 12,
    },

    errorCard: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 22,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
    },

    errorEmoji: {
      fontSize: 32,
      marginBottom: 10,
    },

    errorTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: "900",
    },

    errorText: {
      color: colors.textSecondary,
      fontSize: 12,
      textAlign: "center",
      lineHeight: 19,
      marginTop: 8,
    },

    retryButton: {
      backgroundColor: colors.primary,
      borderRadius: 11,
      paddingHorizontal: 22,
      paddingVertical: 11,
      marginTop: 16,
    },

    retryButtonText: {
      color: "#FFFFFF",
      fontSize: 12,
      fontWeight: "900",
    },

    masteryCard: {
      backgroundColor: colors.primaryDark,
      borderRadius: 22,
      padding: 20,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },

    cardLabel: {
      color: "#E9DDFF",
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 1,
    },

    masteryNumber: {
      color: "#FFFFFF",
      fontSize: 39,
      fontWeight: "900",
      marginTop: 7,
    },

    masteryText: {
      color: "#E9DDFF",
      fontSize: 11,
      marginTop: 3,
    },

    progressCircle: {
      width: 86,
      height: 86,
      borderRadius: 43,
      borderWidth: 7,
      borderColor: "#D8C6FF",
      justifyContent: "center",
      alignItems: "center",
      marginLeft: 10,
    },

    circleText: {
      color: "#FFFFFF",
      fontSize: 19,
      fontWeight: "900",
    },

    circleLabel: {
      color: "#E9DDFF",
      fontSize: 9,
      marginTop: 2,
    },

    sectionHeader: {
      marginTop: 25,
      marginBottom: 12,
    },

    sectionTitle: {
      color: colors.text,
      fontSize: 18,
      fontWeight: "800",
    },

    sectionSubtitle: {
      color: colors.textSecondary,
      fontSize: 11,
      marginTop: 4,
    },

    statsRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: 9,
      marginTop: 13,
    },

    statCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 16,
      paddingVertical: 14,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },

    statIcon: {
      fontSize: 20,
      marginBottom: 7,
    },

    statNumber: {
      color: colors.text,
      fontSize: 19,
      fontWeight: "900",
    },

    statLabel: {
      color: colors.textSecondary,
      fontSize: 9,
      marginTop: 4,
    },

    averageCard: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 15,
      marginTop: 12,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },

    averageLabel: {
      color: colors.textSecondary,
      fontSize: 10,
      fontWeight: "800",
    },

    averageValue: {
      color: colors.success,
      fontSize: 20,
      fontWeight: "900",
    },

    subjectCard: {
      backgroundColor: colors.surface,
      borderRadius: 17,
      padding: 16,
      marginBottom: 11,
      borderWidth: 1,
      borderColor: colors.border,
    },

    subjectHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 11,
    },

    subjectNameRow: {
      flexDirection: "row",
      alignItems: "center",
      flex: 1,
    },

    subjectEmoji: {
      fontSize: 17,
      marginRight: 8,
    },

    subjectName: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "800",
      flexShrink: 1,
    },

    subjectPercentage: {
      color: colors.primary,
      fontSize: 14,
      fontWeight: "900",
    },

    progressBackground: {
      height: 8,
      backgroundColor: colors.surfaceSecondary,
      borderRadius: 10,
      overflow: "hidden",
    },

    progressFill: {
      height: "100%",
      backgroundColor: colors.primary,
      borderRadius: 10,
    },

    subjectInfo: {
      color: colors.textMuted,
      fontSize: 10,
      marginTop: 8,
    },

    topicCard: {
      backgroundColor: colors.surface,
      borderRadius: 15,
      padding: 15,
      marginBottom: 9,
      flexDirection: "row",
      justifyContent: "space-between",
      borderWidth: 1,
      borderColor: colors.border,
    },

    topicName: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "700",
    },

    topicScore: {
      color: colors.success,
      fontSize: 14,
      fontWeight: "900",
    },

    weakCard: {
      backgroundColor: colors.surface,
      borderRadius: 15,
      padding: 15,
      marginBottom: 9,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.danger,
    },

    weakTopic: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "800",
    },

    weakInfo: {
      color: colors.textSecondary,
      fontSize: 10,
      marginTop: 4,
    },

    weakScore: {
      color: colors.danger,
      fontSize: 16,
      fontWeight: "900",
    },

    recommendationCard: {
      backgroundColor: colors.surfaceSecondary,
      borderRadius: 18,
      padding: 17,
      marginTop: 17,
      borderWidth: 1,
      borderColor: colors.border,
    },

    recommendationTitle: {
      color: colors.primary,
      fontSize: 15,
      fontWeight: "900",
      marginBottom: 9,
    },

    recommendationText: {
      color: colors.text,
      fontSize: 12,
      lineHeight: 20,
    },

    empty: {
      color: colors.textSecondary,
      fontSize: 12,
      textAlign: "center",
      padding: 18,
    },
  });
}
