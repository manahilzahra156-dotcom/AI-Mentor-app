
import { useCallback, useEffect, useState } from "react";
import {
    ActivityIndicator,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import { useAppTheme } from "../services/ThemeContext";
import {
    getAssessmentSubmissions,
    getSavedAssessments,
} from "../services/assessmentStorage";
import {
    getLearningStats,
    getSubjects,
    getTopicPerformance,
} from "../services/database";
import { getSupabaseSession } from "../services/supabaseAuth";

const BACKEND_URL = "http://192.168.100.24:3000";

type Recommendation = {
  overview: string;
  strengths: string[];
  priorityTopics: {
    course: string;
    topic: string;
    reason: string;
    priority: string;
    action: string;
  }[];
  recommendedLessons: {
    course: string;
    topic: string;
    reason: string;
    estimatedMinutes: number;
  }[];
  studyPlan: {
    day: string;
    focus: string;
    activities: string[];
    estimatedMinutes: number;
  }[];
  practiceActivities: {
    title: string;
    type: string;
    course: string;
    topic: string;
    description: string;
  }[];
  encouragement: string;
};

function parseResults(value: string | null) {
  if (!value) return {};

  try {
    return JSON.parse(value);
  } catch {
    return {};
  }
}

export default function StudyRecommendationsScreen() {
  const { theme } = useAppTheme();
  const colors = theme.colors;

  const [recommendations, setRecommendations] =
    useState<Recommendation | null>(null);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadRecommendations = useCallback(async () => {
    try {
      setError("");

      // Load actual learning progress from SQLite.
      const [stats, subjects, topicPerformance, assessments] =
        await Promise.all([
          getLearningStats(),
          getSubjects(),
          getTopicPerformance(),
          getSavedAssessments(),
        ]);

      const subjectNames = new Map(
        subjects.map((subject) => [
          subject.id,
          subject.name,
        ])
      );

      const topics = topicPerformance.map((topic) => ({
        course: subjectNames.get(topic.subject_id) || "Unknown course",
        topic: topic.title,
        completed: Boolean(topic.completed),
        attempts: Number(topic.attempts) || 0,
        mastery:
          topic.mastery === null || topic.mastery === undefined
            ? null
            : Number(topic.mastery),
      }));

      // Load previous quiz and assignment submissions.
      const submissionGroups = await Promise.all(
        assessments.map(async (assessment) => {
          const submissions = await getAssessmentSubmissions(
            assessment.id
          );

          return submissions.map((submission) => {
            const parsed = parseResults(submission.results_json);

            const result = parsed.result ?? parsed;

            return {
              kind: assessment.kind,
              course: assessment.course,
              topic: assessment.topic,
              status: submission.status,
              score: submission.score,
              maxScore: submission.max_score,
              feedback:
                typeof result.feedback === "string"
                  ? result.feedback.slice(0, 500)
                  : "",
            };
          });
        })
      );

      const assessmentResults = submissionGroups
        .flat()
        .slice(0, 100);

      const session = await getSupabaseSession();

      if (!session?.access_token) {
        throw new Error(
          "Your login session has expired. Please log in again."
        );
      }

      const response = await fetch(
        `${BACKEND_URL}/assessments/recommendations`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            overall: {
              totalTopics: stats.totalTopics,
              completedTopics: stats.completedTopics,
              completionPercentage: stats.completionPercentage,
              quizzesTaken: stats.quizzesTaken,
              questionsAnswered: stats.questionsAnswered,
              averageScore: stats.averageScore,
              currentStreak: stats.currentStreak,
            },
            topics,
            assessmentResults,
          }),
        }
      );

    const responseText = await response.text();

console.log("Recommendations HTTP status:", response.status);
console.log("Recommendations response:", responseText);

let data: any;

try {
  data = JSON.parse(responseText);
} catch {
  throw new Error(
    `Backend returned a non-JSON response (${response.status}). Check the backend URL and API route.`
  );
}

if (!response.ok) {
  throw new Error(data.error || data.message || "Failed to generate recommendations.");
}

      if (!response.ok) {
        throw new Error(
          data.error || "Unable to generate recommendations."
        );
      }

      if (!data.recommendations) {
        throw new Error("The AI returned an empty recommendation.");
      }

      setRecommendations(data.recommendations);
    } catch (err) {
      console.error("Study recommendations error:", err);

      const message =
        err instanceof Error
          ? err.message
          : "Something went wrong.";

      setError(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadRecommendations();
  }, [loadRecommendations]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadRecommendations();
  };

  const priorityColor = (priority: string) => {
    if (priority === "high") return "#EF4444";
    if (priority === "medium") return "#F59E0B";
    return "#22C55E";
  };

  const Section = ({
    title,
    emoji,
    children,
  }: {
    title: string;
    emoji: string;
    children: React.ReactNode;
  }) => (
    <View
      style={[
        styles.section,
        { backgroundColor: colors.surface },
      ]}
    >
      <Text style={[styles.sectionTitle, { color: colors.text }]}>
        {emoji} {title}
      </Text>
      {children}
    </View>
  );

  if (loading) {
    return (
      <View
        style={[
          styles.center,
          { backgroundColor: colors.background },
        ]}
      >
        <ActivityIndicator size="large" color="#A855F7" />
        <Text style={[styles.loadingText, { color: colors.text }]}>
          Analyzing your learning progress...
        </Text>
        <Text style={styles.loadingSubtext}>
          Preparing your personalized study recommendations
        </Text>
      </View>
    );
  }

  if (error && !recommendations) {
    return (
      <View
        style={[
          styles.center,
          { backgroundColor: colors.background },
        ]}
      >
        <Text style={styles.errorEmoji}>⚠️</Text>
        <Text style={[styles.errorTitle, { color: colors.text }]}>
          Recommendations unavailable
        </Text>
        <Text style={styles.errorMessage}>{error}</Text>

        <TouchableOpacity
          style={styles.retryButton}
          onPress={handleRefresh}
        >
          <Text style={styles.retryButtonText}>
            Try Again
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!recommendations) return null;

  return (
    <ScrollView
      style={[
        styles.container,
        { backgroundColor: colors.background },
      ]}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={handleRefresh}
          tintColor="#A855F7"
        />
      }
    >
      <View style={styles.header}>
        <Text style={styles.headerEmoji}>🧠</Text>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          AI Study Recommendations
        </Text>
        <Text style={styles.headerSubtitle}>
          Your personal AI learning coach analyzes your progress
          and helps you decide what to study next.
        </Text>
      </View>

      <Section title="Learning Overview" emoji="📊">
        <Text style={styles.bodyText}>
          {recommendations.overview}
        </Text>
      </Section>

      {recommendations.strengths.length > 0 && (
        <Section title="Your Strengths" emoji="🌟">
          {recommendations.strengths.map((item, index) => (
            <View key={index} style={styles.bulletRow}>
              <Text style={styles.successBullet}>✓</Text>
              <Text style={[styles.bodyText, styles.flexText]}>
                {item}
              </Text>
            </View>
          ))}
        </Section>
      )}

      {recommendations.priorityTopics.length > 0 && (
        <Section title="Topics to Improve" emoji="🎯">
          {recommendations.priorityTopics.map((item, index) => (
            <View key={index} style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <Text style={[styles.itemTitle, { color: colors.text }]}>
                  {item.topic}
                </Text>
                <View
                  style={[
                    styles.priorityBadge,
                    { backgroundColor: priorityColor(item.priority) },
                  ]}
                >
                  <Text style={styles.priorityText}>
                    {item.priority.toUpperCase()}
                  </Text>
                </View>
              </View>

              <Text style={styles.courseText}>{item.course}</Text>
              <Text style={styles.bodyText}>{item.reason}</Text>

              <View style={styles.actionBox}>
                <Text style={styles.actionLabel}>Recommended action</Text>
                <Text style={styles.bodyText}>{item.action}</Text>
              </View>
            </View>
          ))}
        </Section>
      )}

      {recommendations.recommendedLessons.length > 0 && (
        <Section title="Recommended Lessons" emoji="📚">
          {recommendations.recommendedLessons.map((item, index) => (
            <View key={index} style={styles.itemCard}>
              <Text style={[styles.itemTitle, { color: colors.text }]}>
                {item.topic}
              </Text>
              <Text style={styles.courseText}>{item.course}</Text>
              <Text style={styles.bodyText}>{item.reason}</Text>
              <Text style={styles.timeText}>
                ⏱ {item.estimatedMinutes} minutes
              </Text>
            </View>
          ))}
        </Section>
      )}

      {recommendations.studyPlan.length > 0 && (
        <Section title="Your Study Plan" emoji="🗓️">
          {recommendations.studyPlan.map((item, index) => (
            <View key={index} style={styles.planCard}>
              <View style={styles.planDay}>
                <Text style={styles.planDayText}>{item.day}</Text>
              </View>

              <Text style={[styles.itemTitle, { color: colors.text }]}>
                {item.focus}
              </Text>
{(item.activities ?? []).map(
  (activity: string, activityIndex: number) => (
    <View key={activityIndex} style={styles.bulletRow}>
      <Text style={styles.planBullet}>•</Text>
      <Text style={[styles.bodyText, styles.flexText]}>
        {activity}
      </Text>
    </View>
  )
)}

              <Text style={styles.timeText}>
                
  {item.estimatedMinutes ?? 30} minutes
</Text>
            </View>
          ))}
        </Section>
      )}

      {recommendations.practiceActivities.length > 0 && (
        <Section title="Practice Activities" emoji="💪">
          {recommendations.practiceActivities.map((item, index) => (
            <View key={index} style={styles.itemCard}>
              <Text style={[styles.itemTitle, { color: colors.text }]}>
                {item.title}
              </Text>
              <Text style={styles.courseText}>
                {item.course} · {item.topic}
              </Text>
              <Text style={styles.bodyText}>
                {item.description}
              </Text>
              <Text style={styles.activityType}>
                {item.type.toUpperCase()}
              </Text>
            </View>
          ))}
        </Section>
      )}

      <View style={styles.encouragementCard}>
        <Text style={styles.encouragementEmoji}>🚀</Text>
        <Text style={styles.encouragementTitle}>
          Keep Moving Forward!
        </Text>
        <Text style={styles.encouragementText}>
          {recommendations.encouragement}
        </Text>
      </View>

      <TouchableOpacity
        style={styles.refreshButton}
        onPress={handleRefresh}
        disabled={refreshing}
      >
        <Text style={styles.refreshButtonText}>
          {refreshing ? "Analyzing..." : "↻ Refresh Recommendations"}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 18,
    paddingBottom: 40,
  },
  center: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 25,
  },
  loadingText: {
    fontSize: 18,
    fontWeight: "700",
    marginTop: 18,
  },
  loadingSubtext: {
    color: "#999",
    textAlign: "center",
    marginTop: 8,
  },
  header: {
    alignItems: "center",
    marginBottom: 22,
    paddingTop: 10,
  },
  headerEmoji: {
    fontSize: 48,
    marginBottom: 10,
  },
  headerTitle: {
    fontSize: 25,
    fontWeight: "800",
    textAlign: "center",
  },
  headerSubtitle: {
    color: "#999",
    fontSize: 14,
    textAlign: "center",
    lineHeight: 21,
    marginTop: 9,
  },
  section: {
    borderRadius: 18,
    padding: 17,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: "#33333322",
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "800",
    marginBottom: 15,
  },
  bodyText: {
    color: "#999",
    fontSize: 14,
    lineHeight: 21,
  },
  bulletRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 9,
    gap: 9,
  },
  successBullet: {
    color: "#22C55E",
    fontWeight: "900",
    fontSize: 17,
  },
  planBullet: {
    color: "#A855F7",
    fontSize: 20,
    lineHeight: 21,
  },
  flexText: {
    flex: 1,
  },
  itemCard: {
    backgroundColor: "#A855F710",
    borderRadius: 13,
    padding: 13,
    marginBottom: 12,
  },
  itemHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: "800",
    flex: 1,
    marginBottom: 5,
  },
  courseText: {
    color: "#A855F7",
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 8,
  },
  priorityBadge: {
    borderRadius: 20,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  priorityText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "900",
  },
  actionBox: {
    backgroundColor: "#A855F715",
    padding: 11,
    borderRadius: 10,
    marginTop: 10,
  },
  actionLabel: {
    color: "#A855F7",
    fontWeight: "800",
    marginBottom: 5,
    fontSize: 12,
  },
  timeText: {
    color: "#A855F7",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 10,
  },
  planCard: {
    borderLeftWidth: 3,
    borderLeftColor: "#A855F7",
    paddingLeft: 13,
    marginBottom: 20,
  },
  planDay: {
    backgroundColor: "#A855F720",
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    marginBottom: 9,
  },
  planDayText: {
    color: "#A855F7",
    fontWeight: "800",
    fontSize: 12,
  },
  activityType: {
    color: "#A855F7",
    fontSize: 11,
    fontWeight: "900",
    marginTop: 10,
  },
  encouragementCard: {
    backgroundColor: "#7C3AED",
    borderRadius: 18,
    padding: 20,
    alignItems: "center",
    marginBottom: 18,
  },
  encouragementEmoji: {
    fontSize: 35,
    marginBottom: 8,
  },
  encouragementTitle: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "900",
    marginBottom: 9,
  },
  encouragementText: {
    color: "#FFFFFF",
    textAlign: "center",
    lineHeight: 22,
    fontSize: 14,
  },
  refreshButton: {
    backgroundColor: "#A855F7",
    borderRadius: 13,
    padding: 16,
    alignItems: "center",
  },
  refreshButtonText: {
    color: "#FFFFFF",
    fontWeight: "800",
    fontSize: 14,
  },
  errorEmoji: {
    fontSize: 45,
    marginBottom: 12,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: "800",
    marginBottom: 10,
  },
  errorMessage: {
    color: "#999",
    textAlign: "center",
    lineHeight: 21,
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: "#A855F7",
    paddingHorizontal: 28,
    paddingVertical: 13,
    borderRadius: 12,
  },
  retryButtonText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
});
