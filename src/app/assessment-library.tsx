import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";

import { useAppTheme } from "../services/ThemeContext";
import {
    getSavedAssessments,
    type AssessmentKind,
    type SavedAssessment,
} from "../services/assessmentStorage";

type Filter = "all" | AssessmentKind;

export default function AssessmentLibraryScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const colors = theme.colors;
  const styles = createStyles(colors);

  const [assessments, setAssessments] = useState<SavedAssessment[]>([]);
  const [filter, setFilter] = useState<Filter>("all");
  const [loading, setLoading] = useState(true);

  const loadAssessments = useCallback(async () => {
    try {
      setLoading(true);

      const saved = await getSavedAssessments();
      setAssessments(saved);
    } catch (error) {
      console.error("Failed to load assessments:", error);
      Alert.alert("Error", "Unable to load your saved assessments.");
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadAssessments();
    }, [loadAssessments])
  );

  const filteredAssessments =
    filter === "all"
      ? assessments
      : assessments.filter((item) => item.kind === filter);

  function openAssessment(item: SavedAssessment) {
    router.push({
      pathname: "/assessment/[id]",
      params: { id: item.id },
    });
  }

  function formatDate(value: string) {
    const date = new Date(value.replace(" ", "T") + "Z");

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    return date.toLocaleDateString();
  }

  function FilterButton({
    value,
    label,
  }: {
    value: Filter;
    label: string;
  }) {
    const active = filter === value;

    return (
      <TouchableOpacity
        style={[styles.filterButton, active && styles.activeFilter]}
        onPress={() => setFilter(value)}
        activeOpacity={0.8}
      >
        <Text
          style={[
            styles.filterText,
            active && styles.activeFilterText,
          ]}
        >
          {label}
        </Text>
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.eyebrow}>YOUR LEARNING SPACE</Text>
            <Text style={styles.title}>My Assessments</Text>
            <Text style={styles.subtitle}>
              Your AI-generated quizzes and assignments
            </Text>
          </View>

          <Text style={styles.headerEmoji}>📚</Text>
        </View>

        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>SAVED ASSESSMENTS</Text>
          <Text style={styles.summaryCount}>{assessments.length}</Text>
          <Text style={styles.summaryDescription}>
            Available on this device, including offline
          </Text>
        </View>

        <View style={styles.filters}>
          <FilterButton value="all" label="All" />
          <FilterButton value="quiz" label="Quizzes" />
          <FilterButton value="assignment" label="Assignments" />
        </View>

        {loading ? (
          <ActivityIndicator
            size="large"
            color={colors.primary}
            style={styles.loader}
          />
        ) : filteredAssessments.length === 0 ? (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyEmoji}>📝</Text>
            <Text style={styles.emptyTitle}>
              {filter === "all"
                ? "No assessments yet"
                : `No ${filter === "quiz" ? "quizzes" : "assignments"} yet`}
            </Text>
            <Text style={styles.emptyDescription}>
              Generate an AI assessment from the Practice screen. Your saved
              assessments will appear here.
            </Text>

            <TouchableOpacity
              style={styles.createButton}
              onPress={() => router.push("/assessment-create")}
              activeOpacity={0.85}
            >
              <Text style={styles.createButtonText}>
                Create AI Assessment
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredAssessments.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={styles.assessmentCard}
              onPress={() => openAssessment(item)}
              activeOpacity={0.82}
            >
              <View style={styles.cardTop}>
                <View style={styles.iconBox}>
                  <Text style={styles.cardEmoji}>
                    {item.kind === "quiz" ? "🧠" : "📄"}
                  </Text>
                </View>

                <View style={styles.cardMain}>
                  <Text style={styles.cardTitle} numberOfLines={2}>
                    {item.title}
                  </Text>
                  <Text style={styles.cardCourse} numberOfLines={1}>
                    {item.course} · {item.topic}
                  </Text>
                </View>

                <Text style={styles.cardArrow}>›</Text>
              </View>

              <View style={styles.cardDivider} />

              <View style={styles.cardBottom}>
                <View
                  style={[
                    styles.kindBadge,
                    item.kind === "quiz"
                      ? styles.quizBadge
                      : styles.assignmentBadge,
                  ]}
                >
                  <Text style={styles.kindBadgeText}>
                    {item.kind === "quiz" ? "QUIZ" : "ASSIGNMENT"}
                  </Text>
                </View>

                <Text style={styles.cardMeta}>
                  {item.question_count}{" "}
                  {item.kind === "quiz" ? "questions" : "tasks"}
                </Text>

                <Text style={styles.cardMeta}>
                  {formatDate(item.created_at)}
                </Text>
              </View>
            </TouchableOpacity>
          ))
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
    headerText: {
      flex: 1,
      marginRight: 10,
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
      marginTop: 5,
    },
    headerEmoji: {
      fontSize: 35,
    },
    summaryCard: {
      backgroundColor: colors.primaryDark,
      borderRadius: 19,
      padding: 19,
      marginBottom: 22,
    },
    summaryLabel: {
      color: "#E9DDFF",
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 1,
    },
    summaryCount: {
      color: "#FFFFFF",
      fontSize: 32,
      fontWeight: "900",
      marginTop: 5,
    },
    summaryDescription: {
      color: "#E9DDFF",
      fontSize: 11,
      marginTop: 4,
    },
    filters: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 17,
    },
    filterButton: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 11,
      paddingHorizontal: 5,
      borderRadius: 12,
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
      fontSize: 11,
      fontWeight: "700",
    },
    activeFilterText: {
      color: "#FFFFFF",
    },
    loader: {
      marginTop: 45,
    },
    emptyCard: {
      alignItems: "center",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 18,
      padding: 25,
      marginTop: 8,
    },
    emptyEmoji: {
      fontSize: 38,
      marginBottom: 12,
    },
    emptyTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: "900",
      textAlign: "center",
    },
    emptyDescription: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 19,
      textAlign: "center",
      marginTop: 8,
    },
    createButton: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: 12,
      paddingHorizontal: 18,
      marginTop: 18,
    },
    createButtonText: {
      color: "#FFFFFF",
      fontSize: 12,
      fontWeight: "800",
    },
    assessmentCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 17,
      padding: 15,
      marginBottom: 11,
    },
    cardTop: {
      flexDirection: "row",
      alignItems: "center",
    },
    iconBox: {
      width: 43,
      height: 43,
      borderRadius: 13,
      backgroundColor: colors.surfaceSecondary,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },
    cardEmoji: {
      fontSize: 21,
    },
    cardMain: {
      flex: 1,
    },
    cardTitle: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "800",
    },
    cardCourse: {
      color: colors.textSecondary,
      fontSize: 10,
      marginTop: 5,
    },
    cardArrow: {
      color: colors.textMuted,
      fontSize: 25,
      marginLeft: 8,
    },
    cardDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 12,
    },
    cardBottom: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      flexWrap: "wrap",
      gap: 8,
    },
    kindBadge: {
      paddingHorizontal: 9,
      paddingVertical: 5,
      borderRadius: 7,
    },
    quizBadge: {
      backgroundColor: "#7250B5",
    },
    assignmentBadge: {
      backgroundColor: "#287D75",
    },
    kindBadgeText: {
      color: "#FFFFFF",
      fontSize: 9,
      fontWeight: "900",
    },
    cardMeta: {
      color: colors.textSecondary,
      fontSize: 10,
    },
  });
}