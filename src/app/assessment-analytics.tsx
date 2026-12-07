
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
    AssessmentSubmission,
    getAssessmentSubmissions,
    getSavedAssessments,
    SavedAssessment,
} from "../services/assessmentStorage";

type AnalyticsEntry = {
  assessment: SavedAssessment;
  submission: AssessmentSubmission;
};

type PerformanceEntry = {
  name: string;
  attempts: number;
  score: number;
  maxScore: number;
  percentage: number;
};

function percentage(score: number, maxScore: number) {
  if (maxScore <= 0) return 0;
  return Math.round((score / maxScore) * 100);
}

function formatDate(value: string | null) {
  if (!value) return "Not submitted";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown date";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AssessmentAnalyticsScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();

  const colors = theme.colors as Record<string, string>;

  const background = colors.background ?? "#100D1D";
  const surface = colors.card ?? colors.surface ?? "#211B35";
  const textColor = colors.text ?? "#FFFFFF";
  const muted = colors.textSecondary ?? colors.muted ?? "#A9A2BA";
  const primary = colors.primary ?? "#A78BFA";
  const border = colors.border ?? "#39304F";
  const success = colors.success ?? "#4ADE80";
  const warning = colors.warning ?? "#FBBF24";

  const [entries, setEntries] = useState<AnalyticsEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const assessments = await getSavedAssessments();

      const submissionGroups = await Promise.all(
        assessments.map(async (assessment) => {
          const submissions = await getAssessmentSubmissions(
            assessment.id
          );

          return submissions.map((submission) => ({
            assessment,
            submission,
          }));
        })
      );

      const allEntries = submissionGroups
        .flat()
        .sort((a, b) => {
          const dateA =
            a.submission.submitted_at ??
            a.submission.updated_at;

          const dateB =
            b.submission.submitted_at ??
            b.submission.updated_at;

          return (
            new Date(dateB).getTime() -
            new Date(dateA).getTime()
          );
        });

      setEntries(allEntries);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load assessment analytics."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAnalytics();
    }, [loadAnalytics])
  );

  const completed = entries.filter(
    (entry) => entry.submission.status === "graded"
  );

  const pending = entries.filter(
    (entry) => entry.submission.status === "pending"
  );

  const inProgress = entries.filter(
    (entry) => entry.submission.status === "in_progress"
  );

  const totalScore = completed.reduce(
    (sum, entry) => sum + (entry.submission.score ?? 0),
    0
  );

  const totalMaxScore = completed.reduce(
    (sum, entry) => sum + (entry.submission.max_score ?? 0),
    0
  );

  const averageScore = percentage(totalScore, totalMaxScore);

  const coursePerformance: PerformanceEntry[] = Object.values(
    completed.reduce<Record<string, PerformanceEntry>>(
      (groups, entry) => {
        const name = entry.assessment.course || "Uncategorized";

        if (!groups[name]) {
          groups[name] = {
            name,
            attempts: 0,
            score: 0,
            maxScore: 0,
            percentage: 0,
          };
        }

        groups[name].attempts += 1;
        groups[name].score += entry.submission.score ?? 0;
        groups[name].maxScore +=
          entry.submission.max_score ?? 0;

        groups[name].percentage = percentage(
          groups[name].score,
          groups[name].maxScore
        );

        return groups;
      },
      {}
    )
  ).sort((a, b) => b.percentage - a.percentage);

  const topicPerformance: PerformanceEntry[] = Object.values(
    completed.reduce<Record<string, PerformanceEntry>>(
      (groups, entry) => {
        const name = entry.assessment.topic || "General";

        if (!groups[name]) {
          groups[name] = {
            name,
            attempts: 0,
            score: 0,
            maxScore: 0,
            percentage: 0,
          };
        }

        groups[name].attempts += 1;
        groups[name].score += entry.submission.score ?? 0;
        groups[name].maxScore +=
          entry.submission.max_score ?? 0;

        groups[name].percentage = percentage(
          groups[name].score,
          groups[name].maxScore
        );

        return groups;
      },
      {}
    )
  ).sort((a, b) => a.percentage - b.percentage);

  const recentCompleted = [...completed]
    .sort((a, b) => {
      const dateA =
        a.submission.submitted_at ??
        a.submission.updated_at;

      const dateB =
        b.submission.submitted_at ??
        b.submission.updated_at;

      return (
        new Date(dateB).getTime() -
        new Date(dateA).getTime()
      );
    })
    .slice(0, 8)
    .reverse();

  const StatCard = ({
    label,
    value,
    color,
  }: {
    label: string;
    value: string | number;
    color: string;
  }) => (
    <View
      style={[
        styles.statCard,
        { backgroundColor: surface, borderColor: border },
      ]}
    >
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: muted }]}>
        {label}
      </Text>
    </View>
  );

  const PerformanceBar = ({
    item,
  }: {
    item: PerformanceEntry;
  }) => (
    <View style={styles.performanceItem}>
      <View style={styles.performanceHeader}>
        <Text
          style={[styles.performanceName, { color: textColor }]}
          numberOfLines={1}
        >
          {item.name}
        </Text>

        <Text style={[styles.performanceValue, { color: primary }]}>
          {item.percentage}%
        </Text>
      </View>

      <View
        style={[
          styles.progressTrack,
          { backgroundColor: border },
        ]}
      >
        <View
          style={[
            styles.progressFill,
            {
              width: `${item.percentage}%`,
              backgroundColor:
                item.percentage < 50 ? warning : success,
            },
          ]}
        />
      </View>

      <Text style={[styles.smallText, { color: muted }]}>
        {item.attempts} graded{" "}
        {item.attempts === 1 ? "attempt" : "attempts"}
      </Text>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: background }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={[
              styles.backButton,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <Text style={[styles.backText, { color: textColor }]}>
              ‹ Back
            </Text>
          </TouchableOpacity>

          <Text style={[styles.title, { color: textColor }]}>
            Assessment Analytics
          </Text>

          <Text style={[styles.subtitle, { color: muted }]}>
            Track your learning progress and performance
          </Text>
        </View>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={primary} />
            <Text style={[styles.loadingText, { color: muted }]}>
              Calculating your performance...
            </Text>
          </View>
        ) : error ? (
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: surface, borderColor: border },
            ]}
          >
            <Text style={[styles.sectionTitle, { color: textColor }]}>
              Unable to load analytics
            </Text>

            <Text style={[styles.bodyText, { color: muted }]}>
              {error}
            </Text>

            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: primary }]}
              onPress={loadAnalytics}
            >
              <Text style={styles.actionText}>Try Again</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.statsGrid}>
              <StatCard
                label="Total Attempts"
                value={entries.length}
                color={primary}
              />

              <StatCard
                label="Average Score"
                value={`${averageScore}%`}
                color={success}
              />

              <StatCard
                label="Completed"
                value={completed.length}
                color={success}
              />

              <StatCard
                label="Pending"
                value={pending.length + inProgress.length}
                color={warning}
              />
            </View>

            <View
              style={[
                styles.sectionCard,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: textColor }]}>
                Assessment Status
              </Text>

              <View style={styles.statusRow}>
                <View style={styles.statusItem}>
                  <Text style={[styles.statusNumber, { color: success }]}>
                    {completed.length}
                  </Text>
                  <Text style={[styles.smallText, { color: muted }]}>
                    Completed
                  </Text>
                </View>

                <View style={styles.statusItem}>
                  <Text style={[styles.statusNumber, { color: warning }]}>
                    {pending.length}
                  </Text>
                  <Text style={[styles.smallText, { color: muted }]}>
                    Pending
                  </Text>
                </View>

                <View style={styles.statusItem}>
                  <Text style={[styles.statusNumber, { color: primary }]}>
                    {inProgress.length}
                  </Text>
                  <Text style={[styles.smallText, { color: muted }]}>
                    In Progress
                  </Text>
                </View>
              </View>
            </View>

            <View
              style={[
                styles.sectionCard,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: textColor }]}>
                Recent Score Trend
              </Text>

              {recentCompleted.length === 0 ? (
                <Text style={[styles.bodyText, { color: muted }]}>
                  Complete a graded assessment to see your score trend.
                </Text>
              ) : (
                <>
                  <View style={styles.trendChart}>
                    {recentCompleted.map((entry, index) => {
                      const score = percentage(
                        entry.submission.score ?? 0,
                        entry.submission.max_score ?? 0
                      );

                      return (
                        <View
                          key={entry.submission.id}
                          style={styles.trendColumn}
                        >
                          <Text
                            style={[
                              styles.trendValue,
                              { color: textColor },
                            ]}
                          >
                            {score}%
                          </Text>

                          <View
                            style={[
                              styles.trendTrack,
                              { backgroundColor: border },
                            ]}
                          >
                            <View
                              style={[
                                styles.trendBar,
                                {
                                  height: `${score}%`,
                                  backgroundColor: primary,
                                },
                              ]}
                            />
                          </View>

                          <Text
                            style={[styles.trendLabel, { color: muted }]}
                          >
                            {index + 1}
                          </Text>
                        </View>
                      );
                    })}
                  </View>

                  <Text style={[styles.smallText, { color: muted }]}>
                    Older attempts are on the left; newer attempts are on
                    the right.
                  </Text>
                </>
              )}
            </View>

            <View
              style={[
                styles.sectionCard,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: textColor }]}>
                Course Performance
              </Text>

              {coursePerformance.length === 0 ? (
                <Text style={[styles.bodyText, { color: muted }]}>
                  No graded course results available yet.
                </Text>
              ) : (
                coursePerformance.map((item) => (
                  <PerformanceBar key={item.name} item={item} />
                ))
              )}
            </View>

            <View
              style={[
                styles.sectionCard,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: textColor }]}>
                Topics to Improve
              </Text>

              {topicPerformance.length === 0 ? (
                <Text style={[styles.bodyText, { color: muted }]}>
                  Complete an assessment to discover your weak topics.
                </Text>
              ) : (
                topicPerformance.slice(0, 5).map((item) => (
                  <PerformanceBar key={item.name} item={item} />
                ))
              )}
            </View>

            <View
              style={[
                styles.sectionCard,
                { backgroundColor: surface, borderColor: border },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: textColor }]}>
                Latest Attempts
              </Text>

              {entries.length === 0 ? (
                <Text style={[styles.bodyText, { color: muted }]}>
                  You have not attempted any saved assessments yet.
                </Text>
              ) : (
                entries.slice(0, 6).map((entry) => (
                  <View
                    key={entry.submission.id}
                    style={[
                      styles.attemptRow,
                      { borderBottomColor: border },
                    ]}
                  >
                    <View style={styles.attemptInfo}>
                      <Text
                        style={[styles.attemptTitle, { color: textColor }]}
                        numberOfLines={1}
                      >
                        {entry.assessment.title}
                      </Text>

                      <Text style={[styles.smallText, { color: muted }]}>
                        {entry.assessment.course} ·{" "}
                        {formatDate(entry.submission.submitted_at)}
                      </Text>
                    </View>

                    <View style={styles.attemptResult}>
                      {entry.submission.status === "graded" ? (
                        <Text
                          style={[styles.attemptScore, { color: success }]}
                        >
                          {percentage(
                            entry.submission.score ?? 0,
                            entry.submission.max_score ?? 0
                          )}%
                        </Text>
                      ) : (
                        <Text
                          style={[
                            styles.statusText,
                            {
                              color:
                                entry.submission.status === "pending"
                                  ? warning
                                  : primary,
                            },
                          ]}
                        >
                          {entry.submission.status === "pending"
                            ? "Pending"
                            : "In progress"}
                        </Text>
                      )}
                    </View>
                  </View>
                ))
              )}
            </View>

            <TouchableOpacity
              style={[
                styles.actionButton,
                { backgroundColor: primary },
              ]}
              onPress={() => router.push("/assessment-library" as any)}
            >
              <Text style={styles.actionText}>
                View My Assessments
              </Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 20,
    paddingBottom: 40,
  },
  header: {
    marginBottom: 24,
  },
  backButton: {
    alignSelf: "flex-start",
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 20,
  },
  backText: {
    fontSize: 14,
    fontWeight: "600",
  },
  title: {
    fontSize: 25,
    fontWeight: "800",
  },
  subtitle: {
    fontSize: 14,
    marginTop: 7,
    lineHeight: 21,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 16,
  },
  statCard: {
    width: "48%",
    flexGrow: 1,
    borderRadius: 16,
    padding: 17,
    borderWidth: 1,
  },
  statValue: {
    fontSize: 27,
    fontWeight: "800",
  },
  statLabel: {
    fontSize: 12,
    marginTop: 5,
  },
  sectionCard: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 17,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: "800",
    marginBottom: 16,
  },
  statusRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  statusItem: {
    alignItems: "center",
    flex: 1,
  },
  statusNumber: {
    fontSize: 25,
    fontWeight: "800",
  },
  smallText: {
    fontSize: 11,
    marginTop: 5,
  },
  bodyText: {
    fontSize: 13,
    lineHeight: 20,
  },
  trendChart: {
    height: 175,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-around",
    marginBottom: 12,
  },
  trendColumn: {
    flex: 1,
    height: "100%",
    alignItems: "center",
    justifyContent: "flex-end",
    paddingHorizontal: 4,
  },
  trendValue: {
    fontSize: 10,
    marginBottom: 5,
    fontWeight: "700",
  },
  trendTrack: {
    width: "65%",
    height: 125,
    borderRadius: 8,
    overflow: "hidden",
    justifyContent: "flex-end",
  },
  trendBar: {
    width: "100%",
    borderRadius: 8,
  },
  trendLabel: {
    fontSize: 10,
    marginTop: 6,
  },
  performanceItem: {
    marginBottom: 17,
  },
  performanceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  performanceName: {
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
    marginRight: 12,
  },
  performanceValue: {
    fontSize: 13,
    fontWeight: "800",
  },
  progressTrack: {
    height: 8,
    borderRadius: 8,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 8,
  },
  attemptRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  attemptInfo: {
    flex: 1,
    marginRight: 12,
  },
  attemptTitle: {
    fontSize: 13,
    fontWeight: "700",
  },
  attemptResult: {
    alignItems: "flex-end",
  },
  attemptScore: {
    fontSize: 16,
    fontWeight: "800",
  },
  statusText: {
    fontSize: 11,
    fontWeight: "700",
  },
  emptyCard: {
    padding: 20,
    borderRadius: 16,
    borderWidth: 1,
  },
  center: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 70,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
  },
  actionButton: {
    padding: 15,
    borderRadius: 14,
    alignItems: "center",
    marginTop: 8,
    marginBottom: 15,
  },
  actionText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
});
