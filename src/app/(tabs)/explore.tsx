
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useAppTheme } from "../../services/ThemeContext";
import {
  getAllTopics,
  getSubjects,
  type Subject,
  type Topic,
} from "../../services/database";

export default function ExploreScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const colors = theme.colors;
  const styles = createStyles(colors);

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    try {
      setError("");

      const [savedSubjects, savedTopics] = await Promise.all([
        getSubjects(),
        getAllTopics(),
      ]);

      setSubjects(savedSubjects);
      setTopics(savedTopics);

      if (
        selectedSubject !== null &&
        !savedSubjects.some((subject) => subject.id === selectedSubject)
      ) {
        setSelectedSubject(null);
      }
    } catch (err) {
      console.error("Explore loading error:", err);
      setError("Unable to load learning resources. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [selectedSubject]);

  useFocusEffect(
    useCallback(() => {
      setLoading(true);
      loadData();
    }, [loadData])
  );

  const filteredTopics = useMemo(() => {
    const query = search.trim().toLowerCase();

    return topics.filter((topic) => {
      const matchesSubject =
        selectedSubject === null ||
        topic.subject_id === selectedSubject;

      const matchesSearch =
        !query ||
        topic.title.toLowerCase().includes(query) ||
        (topic.content ?? "").toLowerCase().includes(query);

      return matchesSubject && matchesSearch;
    });
  }, [topics, selectedSubject, search]);

  const selectedSubjectName =
    subjects.find((subject) => subject.id === selectedSubject)?.name ??
    "All Courses";

  const completedCount = topics.filter(
    (topic) => topic.completed === 1
  ).length;

  function openLesson(topicId: number) {
    router.push(`/topic/${topicId}` as any);
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={filteredTopics}
        keyExtractor={(item) => String(item.id)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <>
            <Text style={styles.eyebrow}>DISCOVER • LEARN • GROW</Text>
            <Text style={styles.title}>Explore Learning</Text>
            <Text style={styles.subtitle}>
              Discover courses and build new skills at your own pace.
            </Text>

            <View style={styles.searchContainer}>
              <Text style={styles.searchIcon}>⌕</Text>
              <TextInput
                style={styles.searchInput}
                placeholder="Search courses or lessons..."
                placeholderTextColor={colors.textSecondary}
                value={search}
                onChangeText={setSearch}
                returnKeyType="search"
              />
              {!!search && (
                <TouchableOpacity onPress={() => setSearch("")}>
                  <Text style={styles.clearSearch}>✕</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.statsCard}>
              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{subjects.length}</Text>
                <Text style={styles.statLabel}>Courses</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{topics.length}</Text>
                <Text style={styles.statLabel}>Lessons</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statItem}>
                <Text style={styles.statNumber}>{completedCount}</Text>
                <Text style={styles.statLabel}>Completed</Text>
              </View>
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Browse Courses</Text>
              <Text style={styles.sectionHint}>Choose a subject</Text>
            </View>

            <View style={styles.courseFilters}>
              <TouchableOpacity
                style={[
                  styles.filterChip,
                  selectedSubject === null && styles.filterChipActive,
                ]}
                onPress={() => setSelectedSubject(null)}
              >
                <Text
                  style={[
                    styles.filterText,
                    selectedSubject === null && styles.filterTextActive,
                  ]}
                >
                  All
                </Text>
              </TouchableOpacity>

              {subjects.map((subject) => {
                const active = selectedSubject === subject.id;

                return (
                  <TouchableOpacity
                    key={subject.id}
                    style={[
                      styles.filterChip,
                      active && styles.filterChipActive,
                    ]}
                    onPress={() => setSelectedSubject(subject.id)}
                  >
                    <Text
                      style={[
                        styles.filterText,
                        active && styles.filterTextActive,
                      ]}
                    >
                      {subject.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>
                {search ? "Search Results" : selectedSubjectName}
              </Text>
              <Text style={styles.sectionHint}>
                {filteredTopics.length} lessons
              </Text>
            </View>

            {loading && (
              <ActivityIndicator
                size="large"
                color={colors.primary}
                style={styles.loader}
              />
            )}

            {!!error && (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>Something went wrong</Text>
                <Text style={styles.emptyText}>{error}</Text>
                <TouchableOpacity
                  style={styles.retryButton}
                  onPress={() => {
                    setLoading(true);
                    loadData();
                  }}
                >
                  <Text style={styles.retryText}>Try Again</Text>
                </TouchableOpacity>
              </View>
            )}
          </>
        }
        renderItem={({ item, index }) => {
          const subject = subjects.find(
            (entry) => entry.id === item.subject_id
          );

          return (
            <TouchableOpacity
              style={styles.lessonCard}
              activeOpacity={0.8}
              onPress={() => openLesson(item.id)}
            >
              <View style={styles.lessonTop}>
                <View style={styles.lessonIcon}>
                  <Text style={styles.lessonIconText}>
                    {String(index + 1).padStart(2, "0")}
                  </Text>
                </View>

                <View style={styles.lessonInfo}>
                  <Text style={styles.lessonCourse}>
                    {subject?.name ?? "Learning"}
                  </Text>
                  <Text style={styles.lessonTitle}>{item.title}</Text>
                </View>

                <Text style={styles.lessonArrow}>›</Text>
              </View>

              {!!item.content && (
                <Text style={styles.lessonDescription} numberOfLines={2}>
                  {item.content.replace(/[#*`_]/g, "").trim()}
                </Text>
              )}

              <View style={styles.lessonBottom}>
                <Text style={styles.lessonAction}>Open Lesson</Text>
                <Text style={styles.lessonStatus}>
                  {item.completed === 1 ? "✓ Completed" : "Start learning →"}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          !loading && !error ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptyEmoji}>📚</Text>
              <Text style={styles.emptyTitle}>
                {search ? "No matching lessons" : "No lessons available"}
              </Text>
              <Text style={styles.emptyText}>
                {search
                  ? "Try another search term or select a different course."
                  : "Add courses and lessons in the Topics section to see them here."}
              </Text>
              {!!search && (
                <TouchableOpacity onPress={() => setSearch("")}>
                  <Text style={styles.retryText}>Clear Search</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : null
        }
      />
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

    listContent: {
      padding: 20,
      paddingTop: 55,
      paddingBottom: 35,
    },

    eyebrow: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 1.4,
      marginBottom: 7,
    },

    title: {
      color: colors.text,
      fontSize: 28,
      fontWeight: "900",
    },

    subtitle: {
      color: colors.textSecondary,
      fontSize: 13,
      lineHeight: 20,
      marginTop: 7,
      marginBottom: 20,
    },

    searchContainer: {
      height: 52,
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      marginBottom: 18,
    },

    searchIcon: {
      color: colors.primary,
      fontSize: 25,
      marginRight: 10,
    },

    searchInput: {
      flex: 1,
      color: colors.text,
      fontSize: 13,
    },

    clearSearch: {
      color: colors.textSecondary,
      fontSize: 16,
      padding: 5,
    },

    statsCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 17,
      paddingVertical: 17,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-around",
      marginBottom: 27,
    },

    statItem: {
      alignItems: "center",
      flex: 1,
    },

    statNumber: {
      color: colors.primary,
      fontSize: 23,
      fontWeight: "900",
    },

    statLabel: {
      color: colors.textSecondary,
      fontSize: 10,
      fontWeight: "700",
      marginTop: 4,
    },

    statDivider: {
      width: 1,
      height: 34,
      backgroundColor: colors.border,
    },

    sectionHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 13,
    },

    sectionTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: "900",
    },

    sectionHint: {
      color: colors.textSecondary,
      fontSize: 10,
      fontWeight: "700",
    },

    courseFilters: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      marginBottom: 26,
    },

    filterChip: {
      paddingHorizontal: 15,
      paddingVertical: 10,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },

    filterChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },

    filterText: {
      color: colors.textSecondary,
      fontSize: 11,
      fontWeight: "800",
    },

    filterTextActive: {
      color: "#FFFFFF",
    },

    lessonCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      padding: 15,
      marginBottom: 12,
    },

    lessonTop: {
      flexDirection: "row",
      alignItems: "center",
    },

    lessonIcon: {
      width: 43,
      height: 43,
      borderRadius: 13,
      backgroundColor: colors.surfaceSecondary,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 12,
    },

    lessonIconText: {
      color: colors.primary,
      fontWeight: "900",
      fontSize: 13,
    },

    lessonInfo: {
      flex: 1,
    },

    lessonCourse: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "800",
      marginBottom: 4,
    },

    lessonTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "900",
    },

    lessonArrow: {
      color: colors.primary,
      fontSize: 27,
      marginLeft: 8,
    },

    lessonDescription: {
      color: colors.textSecondary,
      fontSize: 11,
      lineHeight: 17,
      marginTop: 12,
    },

    lessonBottom: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingTop: 11,
      marginTop: 13,
    },

    lessonAction: {
      color: colors.textSecondary,
      fontSize: 10,
      fontWeight: "700",
    },

    lessonStatus: {
      color: colors.success,
      fontSize: 10,
      fontWeight: "900",
    },

    loader: {
      marginVertical: 25,
    },

    emptyCard: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 22,
      alignItems: "center",
      marginTop: 5,
    },

    emptyEmoji: {
      fontSize: 35,
      marginBottom: 10,
    },

    emptyTitle: {
      color: colors.text,
      fontSize: 16,
      fontWeight: "900",
      textAlign: "center",
    },

    emptyText: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 19,
      textAlign: "center",
      marginTop: 8,
    },

    retryButton: {
      backgroundColor: colors.primary,
      borderRadius: 10,
      paddingHorizontal: 17,
      paddingVertical: 10,
      marginTop: 14,
    },

    retryText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "900",
      marginTop: 12,
    },
  });
}
