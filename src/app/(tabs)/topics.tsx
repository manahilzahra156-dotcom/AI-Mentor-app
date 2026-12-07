
import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useAppTheme } from "../../services/ThemeContext";
import {
  addSubject,
  addTopic,
  deleteSubject,
  deleteTopic,
  getSubjects,
  getTopics,
  updateSubject,
  updateTopic,
  type Subject,
  type Topic,
} from "../../services/database";

const subjectIcons: Record<string, string> = {
  Python: "🐍",
  "Mobile Development": "📱",
  "Artificial Intelligence": "🧠",
};

export default function LearnScreen() {
  const router = useRouter();
  const { theme } = useAppTheme();
  const colors = theme.colors;
  const styles = createStyles(colors);

  const [search, setSearch] = useState("");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<number | null>(null);
  const selectedSubjectRef = useRef<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [courseModalVisible, setCourseModalVisible] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [courseName, setCourseName] = useState("");
  const [courseDescription, setCourseDescription] = useState("");
  const [savingCourse, setSavingCourse] = useState(false);

  const [lessonModalVisible, setLessonModalVisible] = useState(false);
  const [editingTopic, setEditingTopic] = useState<Topic | null>(null);
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonContent, setLessonContent] = useState("");
  const [savingLesson, setSavingLesson] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const savedSubjects = await getSubjects();
      setSubjects(savedSubjects);

      const selected =
        savedSubjects.find(
          (item) => item.id === selectedSubjectRef.current
        ) ?? savedSubjects[0];

      if (selected) {
        selectedSubjectRef.current = selected.id;
        setSelectedSubject(selected.id);
        setTopics(await getTopics(selected.id));
      } else {
        selectedSubjectRef.current = null;
        setSelectedSubject(null);
        setTopics([]);
      }
    } catch (err) {
      console.error("Failed to load learning data:", err);
      setError(
        "Could not load your learning data. Please restart and try again."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const filteredSubjects = useMemo(
    () =>
      subjects.filter((subject) =>
        subject.name.toLowerCase().includes(search.trim().toLowerCase())
      ),
    [subjects, search]
  );

  const filteredTopics = useMemo(
    () =>
      topics.filter((topic) =>
        topic.title.toLowerCase().includes(search.trim().toLowerCase())
      ),
    [topics, search]
  );

  function openTopic(topicId: number) {
    router.push({
      pathname: "/topic/[id]",
      params: { id: String(topicId) },
    });
  }

  function openAddCourse() {
    setEditingSubject(null);
    setCourseName("");
    setCourseDescription("");
    setCourseModalVisible(true);
  }

  function openEditCourse(subject: Subject) {
    setEditingSubject(subject);
    setCourseName(subject.name);
    setCourseDescription(subject.description ?? "");
    setCourseModalVisible(true);
  }

  async function handleSaveCourse() {
    const trimmedName = courseName.trim();
    const trimmedDescription = courseDescription.trim();

    if (!trimmedName) {
      Alert.alert(
        "Course name required",
        "Please enter a name for this course."
      );
      return;
    }

    try {
      setSavingCourse(true);

      if (editingSubject) {
        await updateSubject(
          editingSubject.id,
          trimmedName,
          trimmedDescription
        );
      } else {
        const newSubjectId = await addSubject(
          trimmedName,
          trimmedDescription
        );

        selectedSubjectRef.current = newSubjectId;
      }

      setCourseModalVisible(false);
      setEditingSubject(null);

      await loadData();
    } catch (err) {
      console.error("Failed to save course:", err);

      Alert.alert(
        "Could not save course",
        "A course with this name may already exist. Please try a different name."
      );
    } finally {
      setSavingCourse(false);
    }
  }

  function openAddLesson() {
    if (!selectedSubject) {
      Alert.alert("Select a course", "Please select a course before adding a lesson.");
      return;
    }
    setEditingTopic(null);
    setLessonTitle("");
    setLessonContent("");
    setLessonModalVisible(true);
  }

  function openEditLesson(topic: Topic) {
    setEditingTopic(topic);
    setLessonTitle(topic.title);
    setLessonContent(topic.content ?? "");
    setLessonModalVisible(true);
  }

  async function handleSaveLesson() {
    const trimmedTitle = lessonTitle.trim();
    const trimmedContent = lessonContent.trim();

    if (!selectedSubject) {
      Alert.alert("No course selected", "Select a course first.");
      return;
    }
    if (!trimmedTitle) {
      Alert.alert("Lesson title required", "Please enter a title for this lesson.");
      return;
    }
    if (!trimmedContent) {
      Alert.alert("Lesson content required", "Please add the lesson content.");
      return;
    }

    try {
      setSavingLesson(true);
      if (editingTopic) {
        await updateTopic(editingTopic.id, trimmedTitle, trimmedContent);
      } else {
        await addTopic(selectedSubject, trimmedTitle, trimmedContent);
      }
      setLessonModalVisible(false);
      setEditingTopic(null);
      setLessonTitle("");
      setLessonContent("");
      await loadData();
    } catch (err) {
      console.error("Failed to save lesson:", err);
      Alert.alert(
        "Could not save lesson",
        "The lesson could not be saved. Check whether another lesson already uses this title."
      );
    } finally {
      setSavingLesson(false);
    }
  }

  function confirmDeleteLesson(topic: Topic) {
    Alert.alert(
      "Delete lesson?",
      `This will permanently delete "${topic.title}" and its related quiz questions and attempts. This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deleteTopic(topic.id);
              await loadData();
            } catch (err) {
              console.error("Failed to delete lesson:", err);
              Alert.alert("Delete failed", "The lesson could not be deleted. Please try again.");
            }
          },
        },
      ]
    );
  }

  function confirmDeleteCourse(subject: Subject) {
    Alert.alert(
      "Delete course?",
      `This will permanently delete "${subject.name}", including its lessons, quiz questions, and quiz history. This cannot be undone.`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setLoading(true);

              await deleteSubject(subject.id);

              if (selectedSubjectRef.current === subject.id) {
                selectedSubjectRef.current = null;
              }

              await loadData();
            } catch (err) {
              console.error("Failed to delete course:", err);
              setLoading(false);

              Alert.alert(
                "Delete failed",
                "The course could not be deleted. Please try again."
              );
            }
          },
        },
      ]
    );
  }

  async function selectCourse(subject: Subject) {
    selectedSubjectRef.current = subject.id;
    setSelectedSubject(subject.id);

    try {
      setLoading(true);
      setError("");

      setTopics(await getTopics(subject.id));
    } catch (err) {
      console.error("Failed to load course topics:", err);
      setError("Could not load this course. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const completedCount = topics.filter(
    (topic) => topic.completed === 1
  ).length;

  const completion = topics.length
    ? Math.round((completedCount / topics.length) * 100)
    : 0;

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>YOUR LEARNING SPACE</Text>
            <Text style={styles.title}>Learn 📚</Text>
            <Text style={styles.subtitle}>
              Build your knowledge step by step
            </Text>
          </View>

          <Text style={styles.headerEmoji}>🧠</Text>
        </View>

        {/* Progress */}
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>
            YOUR LEARNING PROGRESS
          </Text>

          <View style={styles.summaryRow}>
            <Text style={styles.summaryNumber}>{completion}%</Text>

            <Text style={styles.summarySmall}>
              {completedCount} of {topics.length} topics completed
            </Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${completion}%` },
              ]}
            />
          </View>
        </View>

        {/* Search */}
        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>⌕</Text>

          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search subjects or topics..."
            placeholderTextColor={colors.textMuted}
            style={styles.searchInput}
            returnKeyType="search"
          />

          {!!search && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Text style={styles.clear}>✕</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Course heading */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Your Courses</Text>
            <Text style={styles.sectionSubtitle}>
              Add and manage what you want to learn
            </Text>
          </View>

          <Text style={styles.count}>
            {subjects.length} courses
          </Text>
        </View>

        {/* Add course */}
        <TouchableOpacity
          style={styles.addCourseButton}
          onPress={openAddCourse}
          activeOpacity={0.8}
        >
          <Text style={styles.addCourseIcon}>＋</Text>

          <View style={styles.addCourseTextWrap}>
            <Text style={styles.addCourseTitle}>
              Add a New Course
            </Text>

            <Text style={styles.addCourseSubtitle}>
              Create your own learning subject
            </Text>
          </View>

          <Text style={styles.addCourseArrow}>›</Text>
        </TouchableOpacity>

        {/* Course list */}
        {loading ? (
          <ActivityIndicator
            color={colors.primary}
            size="large"
          />
        ) : error ? (
          <Text style={styles.empty}>{error}</Text>
        ) : filteredSubjects.length ? (
          filteredSubjects.map((subject) => (
            <View
              key={subject.id}
              style={[
                styles.subjectCard,
                selectedSubject === subject.id &&
                  styles.selectedSubject,
              ]}
            >
              <TouchableOpacity
                style={styles.subjectSelect}
                onPress={() => selectCourse(subject)}
                activeOpacity={0.8}
              >
                <Text style={styles.subjectEmoji}>
                  {subjectIcons[subject.name] ?? "📘"}
                </Text>

                <View style={styles.subjectInfo}>
                  <Text style={styles.subjectName}>
                    {subject.name}
                  </Text>

                  <Text
                    style={styles.subjectDescription}
                    numberOfLines={2}
                  >
                    {subject.description ?? "Explore this subject."}
                  </Text>
                </View>

                <Text style={styles.arrow}>
                  {selectedSubject === subject.id ? "✓" : "›"}
                </Text>
              </TouchableOpacity>

              {/* Course actions */}
              <View style={styles.courseActions}>
                <TouchableOpacity
                  style={styles.courseActionButton}
                  onPress={() => openEditCourse(subject)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.editActionText}>
                    ✎ Edit
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.courseActionButton,
                    styles.deleteActionButton,
                  ]}
                  onPress={() => confirmDeleteCourse(subject)}
                  activeOpacity={0.75}
                >
                  <Text style={styles.deleteActionText}>
                    Delete
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        ) : (
          <Text style={styles.empty}>
            {search
              ? "No matching courses found."
              : "No courses yet. Add your first course above."}
          </Text>
        )}

        {/* Topics heading */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>
              {subjects.find(
                (item) => item.id === selectedSubject
              )?.name ?? "Topics"}
            </Text>

            <Text style={styles.sectionSubtitle}>
              Tap a lesson to start learning
            </Text>
          </View>

          <Text style={styles.count}>
            {filteredTopics.length} topics
          </Text>
        </View>

        {/* Add lesson */}
        <TouchableOpacity
          style={styles.addLessonButton}
          onPress={openAddLesson}
          activeOpacity={0.8}
          disabled={!selectedSubject}
        >
          <Text style={styles.addLessonButtonText}>＋  Add a Lesson</Text>
        </TouchableOpacity>

        {/* Topics list */}
        {loading ? (
          <ActivityIndicator color={colors.primary} />
        ) : filteredTopics.length ? (
          <View style={styles.topicCard}>
            {filteredTopics.map((topic, index) => {
              const completed = topic.completed === 1;

              return (
                <View
                  key={topic.id}
                  style={[
                    styles.topicItem,
                    index === filteredTopics.length - 1 && styles.lastTopicItem,
                  ]}
                >
                  <TouchableOpacity
                    style={styles.topicRow}
                    onPress={() => openTopic(topic.id)}
                    activeOpacity={0.75}
                  >
                    <View
                      style={[
                        styles.statusCircle,
                        completed ? styles.completedCircle : styles.pendingCircle,
                      ]}
                    >
                      <Text style={styles.statusText}>{completed ? "✓" : "›"}</Text>
                    </View>

                    <View style={styles.topicInfo}>
                      <Text style={styles.topicName}>{topic.title}</Text>
                      <Text style={styles.topicStatus}>
                        {completed ? "Completed" : "Not started"}
                      </Text>
                    </View>

                    <Text
                      style={[
                        styles.topicPercent,
                        { color: completed ? colors.success : colors.textMuted },
                      ]}
                    >
                      {completed ? "100%" : "0%"}
                    </Text>
                  </TouchableOpacity>

                  <View style={styles.lessonActions}>
                    <TouchableOpacity
                      style={styles.lessonActionButton}
                      onPress={() => openEditLesson(topic)}
                    >
                      <Text style={styles.editActionText}>✎ Edit lesson</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[styles.lessonActionButton, styles.deleteActionButton]}
                      onPress={() => confirmDeleteLesson(topic)}
                    >
                      <Text style={styles.deleteActionText}>Delete</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              );
            })}
          </View>
        ) : (
          <Text style={styles.empty}>
            {search
              ? "No matching topics found."
              : selectedSubject
                ? "No lessons have been added to this course yet."
                : "Add a course to start building your learning space."}
          </Text>
        )}

        <View style={{ height: 30 }} />
      </ScrollView>

      {/* Add / Edit Course Modal */}
      <Modal
        visible={courseModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCourseModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {editingSubject
                ? "Edit Course"
                : "Create a Course"}
            </Text>

            <Text style={styles.modalSubtitle}>
              {editingSubject
                ? "Update your course details."
                : "Give your new course a name and description."}
            </Text>

            <Text style={styles.fieldLabel}>
              COURSE NAME
            </Text>

            <TextInput
              value={courseName}
              onChangeText={setCourseName}
              placeholder="e.g. Web Development"
              placeholderTextColor={colors.textMuted}
              style={styles.modalInput}
              maxLength={60}
              autoCapitalize="words"
              editable={!savingCourse}
            />

            <Text style={styles.fieldLabel}>
              DESCRIPTION (OPTIONAL)
            </Text>

            <TextInput
              value={courseDescription}
              onChangeText={setCourseDescription}
              placeholder="What would you like to learn?"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.modalInput,
                styles.descriptionInput,
              ]}
              multiline
              textAlignVertical="top"
              maxLength={180}
              editable={!savingCourse}
            />

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setCourseModalVisible(false)}
                disabled={savingCourse}
              >
                <Text style={styles.cancelButtonText}>
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveCourse}
                disabled={savingCourse}
              >
                {savingCourse ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {editingSubject
                      ? "Save Changes"
                      : "Create Course"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Add / Edit Lesson Modal */}
      <Modal
        visible={lessonModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLessonModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <View style={[styles.modalCard, styles.lessonModalCard]}>
            <Text style={styles.modalTitle}>
              {editingTopic ? "Edit Lesson" : "Add a Lesson"}
            </Text>
            <Text style={styles.modalSubtitle}>
              Write your lesson using Markdown. It supports headings, lists, bold text, and code fences.
            </Text>

            <Text style={styles.fieldLabel}>LESSON TITLE</Text>
            <TextInput
              value={lessonTitle}
              onChangeText={setLessonTitle}
              placeholder="e.g. Introduction to HTML"
              placeholderTextColor={colors.textMuted}
              style={styles.modalInput}
              maxLength={100}
              editable={!savingLesson}
            />

            <Text style={styles.fieldLabel}>LESSON CONTENT (MARKDOWN)</Text>
            <TextInput
              value={lessonContent}
              onChangeText={setLessonContent}
              placeholder={"# Lesson heading\n\nWrite your explanation here...\n\n## Code example\n```javascript\nconsole.log('Hello');\n```"}
              placeholderTextColor={colors.textMuted}
              style={[styles.modalInput, styles.lessonContentInput]}
              multiline
              textAlignVertical="top"
              editable={!savingLesson}
            />

            <Text style={styles.markdownHint}>
              Tip: Use # for headings, **text** for bold, - for lists, and triple backticks for code blocks.
            </Text>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setLessonModalVisible(false)}
                disabled={savingLesson}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveButton}
                onPress={handleSaveLesson}
                disabled={savingLesson}
              >
                {savingLesson ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveButtonText}>
                    {editingTopic ? "Save Changes" : "Add Lesson"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
      fontSize: 36,
    },

    summaryCard: {
      backgroundColor: colors.primaryDark,
      borderRadius: 20,
      padding: 18,
      marginBottom: 20,
    },

    summaryLabel: {
      color: "#E9DDFF",
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 1,
    },

    summaryRow: {
      flexDirection: "row",
      alignItems: "baseline",
      gap: 12,
      marginVertical: 9,
    },

    summaryNumber: {
      color: "#FFFFFF",
      fontSize: 32,
      fontWeight: "900",
    },

    summarySmall: {
      color: "#E9DDFF",
      fontSize: 11,
    },

    progressTrack: {
      height: 8,
      backgroundColor: "#66518F",
      borderRadius: 10,
      overflow: "hidden",
    },

    progressFill: {
      height: "100%",
      backgroundColor: "#D8C6FF",
      borderRadius: 10,
    },

    searchBox: {
      height: 52,
      backgroundColor: colors.surface,
      borderRadius: 15,
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 15,
      marginBottom: 24,
      borderWidth: 1,
      borderColor: colors.border,
    },

    searchIcon: {
      fontSize: 24,
      color: colors.textSecondary,
      marginRight: 8,
    },

    searchInput: {
      flex: 1,
      color: colors.text,
      fontSize: 13,
    },

    clear: {
      color: colors.textSecondary,
      fontSize: 17,
      padding: 5,
    },

    sectionHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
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

    count: {
      color: colors.primary,
      backgroundColor: colors.primaryLight,
      paddingHorizontal: 9,
      paddingVertical: 6,
      borderRadius: 10,
      fontSize: 10,
      fontWeight: "800",
    },

    addCourseButton: {
      backgroundColor: colors.primaryLight,
      borderRadius: 16,
      padding: 14,
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.primary,
    },

    addCourseIcon: {
      color: colors.primary,
      fontSize: 27,
      fontWeight: "700",
      marginRight: 12,
    },

    addCourseTextWrap: {
      flex: 1,
    },

    addCourseTitle: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "800",
    },

    addCourseSubtitle: {
      color: colors.textSecondary,
      fontSize: 10,
      marginTop: 4,
    },

    addCourseArrow: {
      color: colors.primary,
      fontSize: 25,
      fontWeight: "700",
    },

    subjectCard: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 12,
      marginBottom: 9,
      borderWidth: 1,
      borderColor: colors.border,
    },

    selectedSubject: {
      borderColor: colors.primary,
      backgroundColor: colors.surfaceSecondary,
    },

    subjectSelect: {
      flexDirection: "row",
      alignItems: "center",
    },

    subjectEmoji: {
      fontSize: 27,
      marginRight: 12,
    },

    subjectInfo: {
      flex: 1,
    },

    subjectName: {
      color: colors.text,
      fontWeight: "800",
      fontSize: 13,
    },

    subjectDescription: {
      color: colors.textSecondary,
      fontSize: 10,
      marginTop: 4,
    },

    arrow: {
      color: colors.primary,
      fontSize: 22,
      fontWeight: "800",
      marginLeft: 8,
    },

    courseActions: {
      flexDirection: "row",
      justifyContent: "flex-end",
      marginTop: 9,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      gap: 9,
    },

    courseActionButton: {
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: 9,
      backgroundColor: colors.surfaceSecondary,
    },

    editActionText: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "800",
    },

    deleteActionButton: {
      backgroundColor: colors.input,
    },

    deleteActionText: {
      color: colors.danger,
      fontSize: 10,
      fontWeight: "800",
    },

    addLessonButton: {
      alignSelf: "flex-start",
      backgroundColor: colors.primaryLight,
      borderColor: colors.primary,
      borderWidth: 1,
      borderRadius: 11,
      paddingHorizontal: 14,
      paddingVertical: 9,
      marginBottom: 12,
    },

    addLessonButtonText: {
      color: colors.primary,
      fontSize: 11,
      fontWeight: "800",
    },

    topicCard: {
      backgroundColor: colors.surface,
      borderRadius: 17,
      paddingHorizontal: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },

    topicItem: {
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      paddingBottom: 8,
    },

    lastTopicItem: {
      borderBottomWidth: 0,
    },

    lessonActions: {
      flexDirection: "row",
      justifyContent: "flex-end",
      gap: 8,
      paddingBottom: 3,
    },

    lessonActionButton: {
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 8,
      backgroundColor: colors.surfaceSecondary,
    },

    topicRow: {
      minHeight: 62,
      flexDirection: "row",
      alignItems: "center",
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },

    lastRow: {
      borderBottomWidth: 0,
    },

    statusCircle: {
      width: 27,
      height: 27,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 11,
    },

    completedCircle: {
      backgroundColor: colors.success,
    },

    pendingCircle: {
      backgroundColor: colors.surfaceSecondary,
    },

    statusText: {
      color: colors.text,
      fontWeight: "900",
      fontSize: 14,
    },

    topicInfo: {
      flex: 1,
    },

    topicName: {
      color: colors.text,
      fontWeight: "700",
      fontSize: 12,
    },

    topicStatus: {
      color: colors.textSecondary,
      fontSize: 10,
      marginTop: 4,
    },

    topicPercent: {
      fontSize: 11,
      fontWeight: "900",
      marginRight: 8,
    },

    empty: {
      color: colors.textSecondary,
      textAlign: "center",
      padding: 20,
      fontSize: 12,
    },

    modalOverlay: {
      flex: 1,
      backgroundColor: colors.overlay,
      justifyContent: "center",
      padding: 22,
    },

    modalCard: {
      backgroundColor: colors.surface,
      borderRadius: 22,
      padding: 20,
      borderWidth: 1,
      borderColor: colors.border,
    },

    modalTitle: {
      color: colors.text,
      fontSize: 20,
      fontWeight: "900",
    },

    modalSubtitle: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 6,
      marginBottom: 20,
    },

    fieldLabel: {
      color: colors.textSecondary,
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 1,
      marginBottom: 7,
      marginTop: 8,
    },

    modalInput: {
      backgroundColor: colors.input,
      color: colors.text,
      borderRadius: 12,
      paddingHorizontal: 13,
      paddingVertical: 12,
      fontSize: 13,
      borderWidth: 1,
      borderColor: colors.border,
    },

    descriptionInput: {
      minHeight: 88,
      paddingTop: 12,
    },

    lessonModalCard: {
      maxHeight: "90%",
    },

    lessonContentInput: {
      minHeight: 220,
      maxHeight: 360,
      paddingTop: 12,
      textAlignVertical: "top",
    },

    markdownHint: {
      color: colors.textMuted,
      fontSize: 10,
      lineHeight: 15,
      marginTop: 8,
    },

    modalButtons: {
      flexDirection: "row",
      justifyContent: "flex-end",
      gap: 10,
      marginTop: 22,
    },

    cancelButton: {
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 11,
      backgroundColor: colors.surfaceSecondary,
    },

    cancelButtonText: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: "800",
    },

    saveButton: {
      minWidth: 120,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderRadius: 11,
      backgroundColor: colors.primary,
    },

    saveButtonText: {
      color: "#FFFFFF",
      fontSize: 12,
      fontWeight: "800",
    },
  });
}
