
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useAppTheme } from "../../services/ThemeContext";
import {
  getAllTopics,
  getLearningStats,
  getSubjectProgress,
  type LearningStats,
  type SubjectProgress,
  type Topic,
} from "../../services/database";

export default function HomeScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const colors = theme.colors;
  const styles = createStyles(colors);

  const [stats, setStats] = useState<LearningStats | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [subjects, setSubjects] = useState<SubjectProgress[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [learningStats, allTopics, subjectProgress] =
        await Promise.all([
          getLearningStats(),
          getAllTopics(),
          getSubjectProgress(),
        ]);

      setStats(learningStats);
      setTopics(allTopics);
      setSubjects(subjectProgress);
    } catch (err) {
      console.error("Dashboard loading failed:", err);
      setError("Unable to load your learning dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  const incompleteTopics = topics.filter(
    (topic) => topic.completed !== 1
  );

  const continueTopic = incompleteTopics[0] ?? null;

  const recommendedTopic =
    incompleteTopics.length > 1
      ? incompleteTopics[1]
      : null;

  const getSubjectName = (subjectId: number) => {
    return (
      subjects.find((subject) => subject.id === subjectId)?.name ??
      "Your course"
    );
  };

  const greeting = () => {
    const hour = new Date().getHours();

    if (hour < 12) return "Good morning 👋";
    if (hour < 17) return "Good afternoon 👋";
    return "Good evening 👋";
  };

  const openTopic = (topic: Topic) => {
    router.push(`/topic/${topic.id}`);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        <View style={styles.header}>
          <View style={styles.headerBrand}>
            <Image
              source={require("../../../assets/images/ai-mentor-logo.png")}
              style={styles.headerLogo}
              resizeMode="contain"
            />

            <View>
              <Text style={styles.brandName}>AI Mentor</Text>
              <Text style={styles.smallText}>{greeting()}</Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.notification}
            onPress={() => router.push("/(tabs)/profile")}
          >
            <Text style={styles.notificationText}>⚙️</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.title}>Ready to learn today?</Text>
        <Text style={styles.subtitle}>
          Make today a step forward.
        </Text>

        {loading ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.loadingText}>
              Loading your learning journey...
            </Text>
          </View>
        ) : error ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>Dashboard unavailable</Text>
            <Text style={styles.emptyText}>{error}</Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={loadDashboard}
            >
              <Text style={styles.primaryButtonText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        ) : stats ? (
          <>
            {/* Learning Statistics */}
            <View style={styles.xpCard}>
              <Text style={styles.xpLabel}>
                YOUR LEARNING JOURNEY
              </Text>

              <Text style={styles.xpTitle}>
                Keep growing! 🚀
              </Text>

              <Text style={styles.xpSubtitle}>
                Every lesson brings you closer to your goals.
              </Text>

              <View style={styles.statsGrid}>
                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>
                    {stats.completedTopics}
                  </Text>
                  <Text style={styles.statLabel}>
                    Lessons completed
                  </Text>
                </View>

                <View style={styles.statDivider} />

                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>
                    {stats.quizzesTaken}
                  </Text>
                  <Text style={styles.statLabel}>
                    Quizzes taken
                  </Text>
                </View>

                <View style={styles.statDivider} />

                <View style={styles.statItem}>
                  <Text style={styles.statNumber}>
                    {stats.averageScore}%
                  </Text>
                  <Text style={styles.statLabel}>
                    Average score
                  </Text>
                </View>
              </View>
            </View>

            {/* Streak */}
            <View style={styles.streakCard}>
              <View style={styles.streakIcon}>
                <Text style={styles.streakEmoji}>🔥</Text>
              </View>

              <View style={styles.streakInfo}>
                <Text style={styles.streakTitle}>
                  {stats.currentStreak} Day Streak
                </Text>

                <Text style={styles.streakSubtitle}>
                  {stats.currentStreak > 0
                    ? "Keep learning every day!"
                    : "Complete a lesson or quiz to start your streak!"}
                </Text>
              </View>

              <Text style={styles.streakNumber}>
                {stats.currentStreak}
              </Text>
            </View>

            {/* Overall Progress */}
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>
                  Your Learning Progress 🎯
                </Text>

                <Text style={styles.percentage}>
                  {stats.completionPercentage}%
                </Text>
              </View>

              <Text style={styles.description}>
                {stats.completedTopics} of {stats.totalTopics} lessons
                completed
              </Text>

              <View style={styles.progressBackground}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(
                        100,
                        Math.max(0, stats.completionPercentage)
                      )}%`,
                    },
                  ]}
                />
              </View>

              <Text style={styles.goalFooter}>
                {stats.totalTopics === 0
                  ? "Add a course and start your learning journey."
                  : stats.completionPercentage === 100
                    ? "Amazing! You completed all your lessons!"
                    : "Keep going. Every lesson counts!"}
              </Text>
            </View>

            {/* Continue Learning */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                Continue Learning
              </Text>

              <TouchableOpacity
                onPress={() => router.push("/(tabs)/topics")}
              >
                <Text style={styles.viewAll}>View All →</Text>
              </TouchableOpacity>
            </View>

            {continueTopic ? (
              <View style={styles.learningCard}>
                <View style={styles.subjectIcon}>
                  <Text style={styles.pythonIcon}>📖</Text>
                </View>

                <View style={styles.learningInfo}>
                  <Text style={styles.learningTitle}>
                    {getSubjectName(continueTopic.subject_id)}
                  </Text>

                  <Text style={styles.learningTopic}>
                    {continueTopic.title}
                  </Text>

                  <Text style={styles.learningProgress}>
                    Not completed
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.continueButton}
                  onPress={() => openTopic(continueTopic)}
                >
                  <Text style={styles.continueText}>Continue</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>
                  {topics.length === 0
                    ? "No lessons yet"
                    : "All lessons completed! 🎉"}
                </Text>

                <Text style={styles.emptyText}>
                  {topics.length === 0
                    ? "Add your first course and lesson to get started."
                    : "Excellent work! Add more lessons to continue learning."}
                </Text>

                <TouchableOpacity
                  style={styles.primaryButton}
                  onPress={() => router.push("/(tabs)/topics")}
                >
                  <Text style={styles.primaryButtonText}>
                    Explore Courses
                  </Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Quick Actions */}
            <Text style={styles.sectionTitle}>Quick Actions</Text>

            <View style={styles.quickActions}>
              <TouchableOpacity
                style={styles.actionCard}
                onPress={() => router.push("/(tabs)/topics")}
              >
                <View style={styles.actionIconBox}>
                  <Text style={styles.actionIcon}>📚</Text>
                </View>

                <Text style={styles.actionText}>Learn</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionCard}
                onPress={() => router.push("/(tabs)/practice")}
              >
                <View style={styles.actionIconBox}>
                  <Text style={styles.actionIcon}>🎯</Text>
                </View>

                <Text style={styles.actionText}>Practice</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.actionCard}
                onPress={() => router.push("/chat")}
              >
                <View style={styles.actionIconBox}>
                  <Text style={styles.actionIcon}>🤖</Text>
                </View>

                <Text style={styles.actionText}>Ask Mentor</Text>
              </TouchableOpacity>
            </View>

            {/* Recommended Lesson */}
            <Text style={styles.sectionTitle}>
              Recommended for You
            </Text>

            {recommendedTopic ? (
              <View style={styles.recommendationCard}>
                <View style={styles.recommendationIcon}>
                  <Text style={styles.recommendationEmoji}>💡</Text>
                </View>

                <View style={styles.recommendationInfo}>
                  <Text style={styles.recommendationTitle}>
                    {recommendedTopic.title}
                  </Text>

                  <Text style={styles.recommendationText}>
                    {getSubjectName(recommendedTopic.subject_id)}
                  </Text>
                </View>

                <TouchableOpacity
                  style={styles.startButton}
                  onPress={() => openTopic(recommendedTopic)}
                >
                  <Text style={styles.startText}>Start</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  Add more lessons to receive your next recommendation.
                </Text>
              </View>
            )}

            {/* Course Progress */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                Your Courses
              </Text>

              <TouchableOpacity
                onPress={() => router.push("/(tabs)/topics")}
              >
                <Text style={styles.viewAll}>Manage →</Text>
              </TouchableOpacity>
            </View>

            {subjects.length > 0 ? (
              subjects.map((subject) => (
                <TouchableOpacity
                  key={subject.id}
                  style={styles.courseCard}
                  onPress={() => router.push("/(tabs)/topics")}
                >
                  <View style={styles.courseTop}>
                    <Text style={styles.courseName}>
                      {subject.name}
                    </Text>

                    <Text style={styles.coursePercentage}>
                      {subject.percentage}%
                    </Text>
                  </View>

                  <View style={styles.progressBackground}>
                    <View
                      style={[
                        styles.progressFill,
                        {
                          width: `${Math.min(
                            100,
                            Math.max(0, subject.percentage)
                          )}%`,
                        },
                      ]}
                    />
                  </View>

                  <Text style={styles.courseDetails}>
                    {subject.completed_topics} of {subject.total_topics} lessons
                    completed
                  </Text>
                </TouchableOpacity>
              ))
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyText}>
                  Your courses will appear here.
                </Text>
              </View>
            )}

            {/* Practice Statistics */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>
                Practice Activity
              </Text>

              <Text style={styles.description}>
                {stats.questionsAnswered} questions answered across your quizzes.
              </Text>

              <TouchableOpacity
                style={styles.primaryButton}
                onPress={() => router.push("/(tabs)/practice")}
              >
                <Text style={styles.primaryButtonText}>
                  View Practice Statistics
                </Text>
              </TouchableOpacity>
            </View>
          </>
        ) : null}

        <View style={{ height: 20 }} />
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
      paddingTop: 45,
      paddingBottom: 30,
    },

    header: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 15,
    },

    headerBrand: {
      flexDirection: "row",
      alignItems: "center",
      gap: 11,
    },

    headerLogo: {
      width: 49,
      height: 49,
      borderRadius: 14,
    },

    brandName: {
      fontSize: 17,
      fontWeight: "900",
      color: colors.primary,
      marginBottom: 3,
    },

    smallText: {
      fontSize: 12,
      color: colors.textSecondary,
    },

    title: {
      fontSize: 23,
      fontWeight: "800",
      color: colors.text,
    },

    subtitle: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 5,
      marginBottom: 22,
    },

    notification: {
      width: 46,
      height: 46,
      borderRadius: 16,
      backgroundColor: colors.surface,
      justifyContent: "center",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },

    notificationText: {
      fontSize: 19,
    },

    xpCard: {
      backgroundColor: colors.primaryDark,
      borderRadius: 22,
      padding: 20,
      marginBottom: 15,
    },

    xpLabel: {
      color: "#E9DDFF",
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 1,
    },

    xpTitle: {
      color: "#FFFFFF",
      fontSize: 21,
      fontWeight: "800",
      marginTop: 7,
    },

    xpSubtitle: {
      color: "#E9DDFF",
      fontSize: 11,
      marginTop: 5,
    },

    statsGrid: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginTop: 22,
      paddingTop: 16,
      borderTopWidth: 1,
      borderTopColor: "rgba(255,255,255,0.25)",
    },

    statItem: {
      flex: 1,
      alignItems: "center",
    },

    statNumber: {
      color: "#FFFFFF",
      fontSize: 21,
      fontWeight: "900",
    },

    statLabel: {
      color: "#E9DDFF",
      fontSize: 9,
      marginTop: 5,
      textAlign: "center",
    },

    statDivider: {
      width: 1,
      height: 35,
      backgroundColor: "rgba(255,255,255,0.3)",
    },

    streakCard: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      padding: 16,
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },

    streakIcon: {
      width: 48,
      height: 48,
      borderRadius: 15,
      backgroundColor: colors.surfaceSecondary,
      justifyContent: "center",
      alignItems: "center",
    },

    streakEmoji: {
      fontSize: 25,
    },

    streakInfo: {
      flex: 1,
      marginLeft: 12,
    },

    streakTitle: {
      color: colors.text,
      fontSize: 15,
      fontWeight: "800",
    },

    streakSubtitle: {
      color: colors.textSecondary,
      fontSize: 11,
      marginTop: 4,
    },

    streakNumber: {
      color: colors.primary,
      fontSize: 28,
      fontWeight: "900",
    },

    card: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      padding: 18,
      marginBottom: 25,
      borderWidth: 1,
      borderColor: colors.border,
    },

    rowBetween: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },

    cardTitle: {
      fontSize: 16,
      fontWeight: "800",
      color: colors.text,
    },

    percentage: {
      color: colors.primary,
      fontWeight: "800",
      fontSize: 15,
    },

    description: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 8,
      marginBottom: 15,
    },

    progressBackground: {
      height: 9,
      backgroundColor: colors.surfaceSecondary,
      borderRadius: 10,
      overflow: "hidden",
    },

    progressFill: {
      height: "100%",
      backgroundColor: colors.primary,
      borderRadius: 10,
    },

    goalFooter: {
      color: colors.success,
      fontSize: 11,
      fontWeight: "600",
      marginTop: 10,
    },

    sectionHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 12,
    },

    sectionTitle: {
      fontSize: 17,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 12,
    },

    viewAll: {
      fontSize: 12,
      color: colors.primary,
      fontWeight: "700",
    },

    learningCard: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      padding: 15,
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 25,
      borderWidth: 1,
      borderColor: colors.border,
    },

    subjectIcon: {
      width: 52,
      height: 52,
      borderRadius: 15,
      backgroundColor: colors.surfaceSecondary,
      justifyContent: "center",
      alignItems: "center",
    },

    pythonIcon: {
      fontSize: 27,
    },

    learningInfo: {
      flex: 1,
      marginLeft: 12,
    },

    learningTitle: {
      fontSize: 15,
      fontWeight: "800",
      color: colors.text,
    },

    learningTopic: {
      fontSize: 12,
      color: colors.textSecondary,
      marginTop: 3,
    },

    learningProgress: {
      fontSize: 11,
      color: colors.primary,
      marginTop: 4,
      fontWeight: "600",
    },

    continueButton: {
      backgroundColor: colors.primary,
      paddingHorizontal: 13,
      paddingVertical: 10,
      borderRadius: 12,
    },

    continueText: {
      color: "#FFFFFF",
      fontSize: 11,
      fontWeight: "800",
    },

    quickActions: {
      flexDirection: "row",
      gap: 10,
      marginBottom: 25,
    },

    actionCard: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: 17,
      paddingVertical: 16,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },

    actionIconBox: {
      width: 43,
      height: 43,
      borderRadius: 14,
      backgroundColor: colors.surfaceSecondary,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 8,
    },

    actionIcon: {
      fontSize: 22,
    },

    actionText: {
      fontSize: 11,
      color: colors.text,
      fontWeight: "700",
    },

    recommendationCard: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      padding: 15,
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 25,
    },

    recommendationIcon: {
      width: 43,
      height: 43,
      borderRadius: 13,
      backgroundColor: colors.surfaceSecondary,
      justifyContent: "center",
      alignItems: "center",
    },

    recommendationEmoji: {
      fontSize: 21,
    },

    recommendationInfo: {
      flex: 1,
      marginLeft: 12,
    },

    recommendationTitle: {
      fontSize: 14,
      fontWeight: "800",
      color: colors.text,
    },

    recommendationText: {
      fontSize: 11,
      color: colors.textSecondary,
      marginTop: 4,
    },

    startButton: {
      backgroundColor: colors.primaryLight,
      paddingHorizontal: 15,
      paddingVertical: 9,
      borderRadius: 12,
    },

    startText: {
      color: colors.primary,
      fontWeight: "800",
      fontSize: 11,
    },

    courseCard: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 15,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },

    courseTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 12,
    },

    courseName: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "800",
      flex: 1,
    },

    coursePercentage: {
      color: colors.primary,
      fontWeight: "800",
      fontSize: 13,
    },

    courseDetails: {
      color: colors.textSecondary,
      fontSize: 10,
      marginTop: 8,
    },

    loadingCard: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      padding: 35,
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
    },

    loadingText: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 12,
    },

    emptyCard: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      padding: 20,
      alignItems: "center",
      marginBottom: 20,
      borderWidth: 1,
      borderColor: colors.border,
    },

    emptyTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: "800",
      textAlign: "center",
    },

    emptyText: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 8,
      textAlign: "center",
      lineHeight: 19,
    },

    primaryButton: {
      backgroundColor: colors.primary,
      paddingHorizontal: 18,
      paddingVertical: 11,
      borderRadius: 12,
      marginTop: 15,
    },

    primaryButtonText: {
      color: "#FFFFFF",
      fontSize: 12,
      fontWeight: "800",
    },
  });
}
