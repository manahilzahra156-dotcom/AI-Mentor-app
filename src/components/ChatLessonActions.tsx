
import { useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

import {
    addTopic,
    getSubjects,
    getTopics,
    updateTopic,
    type Subject,
    type Topic,
} from "../services/database";

import {
    improveLesson,
    type LessonImprovementAction,
} from "../services/aiLessonService";

import { useAppTheme } from "../services/ThemeContext";

type Props = {
  content: string;
};

type Mode = "add" | "create" | "improve";

const improvementOptions: {
  value: LessonImprovementAction;
  label: string;
  description: string;
}[] = [
  {
    value: "expand",
    label: "Expand",
    description: "Add detail and more examples",
  },
  {
    value: "simplify",
    label: "Simplify",
    description: "Make it easier to understand",
  },
  {
    value: "correct",
    label: "Correct",
    description: "Fix errors and improve accuracy",
  },
  {
    value: "organize",
    label: "Organize",
    description: "Improve headings and structure",
  },
];

export default function ChatLessonActions({ content }: Props) {
  const { theme } = useAppTheme();
  const colors = theme.colors;
  const styles = createStyles(colors);

  const [visible, setVisible] = useState(false);
  const [mode, setMode] = useState<Mode>("add");

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);

  const [subjectId, setSubjectId] = useState<number | null>(null);
  const [topicId, setTopicId] = useState<number | null>(null);

  const [newTitle, setNewTitle] = useState("");
  const [action, setAction] =
    useState<LessonImprovementAction>("expand");

  const [preview, setPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingSubjects, setLoadingSubjects] = useState(false);

  const selectedSubject = useMemo(
    () => subjects.find((item) => item.id === subjectId) ?? null,
    [subjects, subjectId]
  );

  const selectedTopic = useMemo(
    () => topics.find((item) => item.id === topicId) ?? null,
    [topics, topicId]
  );

  const openEditor = async () => {
    setVisible(true);
    setPreview(null);
    setMode("add");
    setTopicId(null);
    setNewTitle("");
    setLoadingSubjects(true);

    try {
      const result = await getSubjects();

      setSubjects(result);

      if (result.length > 0) {
        setSubjectId(result[0].id);
      } else {
        setSubjectId(null);
      }
    } catch (error) {
      Alert.alert(
        "Courses unavailable",
        error instanceof Error
          ? error.message
          : "Unable to load your courses."
      );
    } finally {
      setLoadingSubjects(false);
    }
  };

  useEffect(() => {
    if (!visible || subjectId === null) {
      setTopics([]);
      setTopicId(null);
      return;
    }

    let active = true;

    const loadTopics = async () => {
      try {
        const result = await getTopics(subjectId);

        if (!active) return;

        setTopics(result);
        setTopicId(null);
      } catch (error) {
        if (active) {
          Alert.alert(
            "Lessons unavailable",
            error instanceof Error
              ? error.message
              : "Unable to load lessons."
          );
        }
      }
    };

    loadTopics();

    return () => {
      active = false;
    };
  }, [visible, subjectId]);

  const closeEditor = () => {
    if (loading) return;

    setVisible(false);
    setPreview(null);
  };

  const saveToExistingLesson = async () => {
    if (!selectedTopic) {
      Alert.alert("Select a lesson", "Choose the lesson to update.");
      return;
    }

    try {
      setLoading(true);

      const existingContent = selectedTopic.content?.trim() ?? "";
      const updatedContent = existingContent
        ? `${existingContent}\n\n---\n\n## Additional notes\n\n${content.trim()}`
        : content.trim();

      await updateTopic(
        selectedTopic.id,
        selectedTopic.title,
        updatedContent
      );

      Alert.alert(
        "Lesson updated",
        `"${selectedTopic.title}" has been updated successfully.`,
        [{ text: "OK", onPress: () => setVisible(false) }]
      );
    } catch (error) {
      Alert.alert(
        "Unable to update lesson",
        error instanceof Error
          ? error.message
          : "Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const createNewLesson = async () => {
    const title = newTitle.trim();

    if (subjectId === null) {
      Alert.alert("Select a course", "Choose a course first.");
      return;
    }

    if (!title) {
      Alert.alert("Lesson title required", "Enter a title for this lesson.");
      return;
    }

    try {
      setLoading(true);

      await addTopic(subjectId, title, content.trim());

      Alert.alert(
        "Lesson created",
        `"${title}" has been added to ${selectedSubject?.name ?? "your course"}.`,
        [{ text: "OK", onPress: () => setVisible(false) }]
      );
    } catch (error) {
      Alert.alert(
        "Unable to create lesson",
        error instanceof Error
          ? error.message
          : "Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const generatePreview = async () => {
    if (!selectedTopic) {
      Alert.alert("Select a lesson", "Choose the lesson to improve.");
      return;
    }

    if (!selectedTopic.content?.trim()) {
      Alert.alert(
        "Empty lesson",
        "This lesson has no content to improve. Add some content first."
      );
      return;
    }

    if (!selectedSubject) {
      Alert.alert("Select a course", "Choose a course first.");
      return;
    }

    try {
      setLoading(true);
      setPreview(null);

      const improved = await improveLesson(
        selectedSubject.name,
        selectedTopic.title,
        selectedTopic.content,
        action
      );

      setPreview(improved);
    } catch (error) {
      Alert.alert(
        "AI improvement failed",
        error instanceof Error
          ? error.message
          : "Unable to improve this lesson."
      );
    } finally {
      setLoading(false);
    }
  };

  const saveImprovedLesson = async () => {
    if (!selectedTopic || preview === null) return;

    try {
      setLoading(true);

      await updateTopic(
        selectedTopic.id,
        selectedTopic.title,
        preview
      );

      Alert.alert(
        "Lesson saved",
        `"${selectedTopic.title}" has been updated with the AI improvements.`,
        [{ text: "OK", onPress: () => setVisible(false) }]
      );
    } catch (error) {
      Alert.alert(
        "Save failed",
        error instanceof Error
          ? error.message
          : "Unable to save the improved lesson."
      );
    } finally {
      setLoading(false);
    }
  };

  const changeMode = (nextMode: Mode) => {
    setMode(nextMode);
    setPreview(null);
    setTopicId(null);
  };

  return (
    <>
      <Pressable
        style={styles.openButton}
        onPress={openEditor}
        accessibilityRole="button"
        accessibilityLabel="Save AI response to a lesson"
      >
        <Text style={styles.openButtonText}>＋ Add to Lesson</Text>
      </Pressable>

      <Modal
        visible={visible}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={closeEditor}
      >
        <View style={styles.container}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Connect with Lessons</Text>
              <Text style={styles.subtitle}>
                Save or improve your learning material
              </Text>
            </View>

            <Pressable
              onPress={closeEditor}
              disabled={loading}
              style={styles.closeButton}
            >
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
          </View>

          <View style={styles.tabs}>
            {([
              ["add", "Add to lesson"],
              ["create", "New lesson"],
              ["improve", "Improve lesson"],
            ] as [Mode, string][]).map(([value, label]) => (
              <Pressable
                key={value}
                style={[
                  styles.tab,
                  mode === value && styles.activeTab,
                ]}
                onPress={() => changeMode(value)}
                disabled={loading}
              >
                <Text
                  style={[
                    styles.tabText,
                    mode === value && styles.activeTabText,
                  ]}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>

          <ScrollView
            style={styles.body}
            contentContainerStyle={styles.bodyContent}
            keyboardShouldPersistTaps="handled"
          >
            {loadingSubjects ? (
              <View style={styles.loadingBox}>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.muted}>Loading your courses...</Text>
              </View>
            ) : (
              <>
                <Text style={styles.sectionTitle}>1. Choose a course</Text>

                {subjects.length === 0 ? (
                  <Text style={styles.emptyText}>
                    You have no courses yet. Create a course in the Learn
                    section first.
                  </Text>
                ) : (
                  <View style={styles.selectionList}>
                    {subjects.map((subject) => (
                      <Pressable
                        key={subject.id}
                        style={[
                          styles.selectionItem,
                          subjectId === subject.id &&
                            styles.selectedItem,
                        ]}
                        onPress={() => {
                          setSubjectId(subject.id);
                          setTopicId(null);
                          setPreview(null);
                        }}
                      >
                        <Text
                          style={[
                            styles.selectionText,
                            subjectId === subject.id &&
                              styles.selectedText,
                          ]}
                        >
                          {subject.name}
                        </Text>

                        {subjectId === subject.id && (
                          <Text style={styles.check}>✓</Text>
                        )}
                      </Pressable>
                    ))}
                  </View>
                )}

                {mode === "create" && (
                  <>
                    <Text style={styles.sectionTitle}>
                      2. Enter the lesson title
                    </Text>

                    <TextInput
                      style={styles.textInput}
                      value={newTitle}
                      onChangeText={setNewTitle}
                      placeholder="e.g. Introduction to Python Functions"
                      placeholderTextColor={colors.textMuted}
                      maxLength={150}
                    />

                    <Text style={styles.helper}>
                      The complete AI response will become the lesson content.
                    </Text>

                    <Pressable
                      style={[
                        styles.primaryButton,
                        (loading || subjects.length === 0) &&
                          styles.disabledButton,
                      ]}
                      onPress={createNewLesson}
                      disabled={loading || subjects.length === 0}
                    >
                      {loading ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text style={styles.primaryButtonText}>
                          Create lesson
                        </Text>
                      )}
                    </Pressable>
                  </>
                )}

                {(mode === "add" || mode === "improve") && (
                  <>
                    <Text style={styles.sectionTitle}>
                      2. Choose a lesson
                    </Text>

                    {subjectId === null ? (
                      <Text style={styles.emptyText}>
                        Select a course to see its lessons.
                      </Text>
                    ) : topics.length === 0 ? (
                      <Text style={styles.emptyText}>
                        No lessons found in this course.
                      </Text>
                    ) : (
                      <View style={styles.selectionList}>
                        {topics.map((topic) => (
                          <Pressable
                            key={topic.id}
                            style={[
                              styles.selectionItem,
                              topicId === topic.id &&
                                styles.selectedItem,
                            ]}
                            onPress={() => {
                              setTopicId(topic.id);
                              setPreview(null);
                            }}
                          >
                            <View style={{ flex: 1 }}>
                              <Text
                                style={[
                                  styles.selectionText,
                                  topicId === topic.id &&
                                    styles.selectedText,
                                ]}
                              >
                                {topic.title}
                              </Text>
                              <Text style={styles.topicStatus}>
                                {topic.completed ? "Completed" : "In progress"}
                              </Text>
                            </View>

                            {topicId === topic.id && (
                              <Text style={styles.check}>✓</Text>
                            )}
                          </Pressable>
                        ))}
                      </View>
                    )}
                  </>
                )}

                {mode === "add" && (
                  <>
                    <Text style={styles.sectionTitle}>
                      3. Add AI response
                    </Text>

                    <View style={styles.previewCard}>
                      <Text style={styles.previewLabel}>
                        CONTENT TO ADD
                      </Text>
                      <Text style={styles.previewText} numberOfLines={12}>
                        {content}
                      </Text>
                    </View>

                    <Text style={styles.helper}>
                      Your AI response will be appended to the selected lesson.
                      Existing lesson content and completion status are preserved.
                    </Text>

                    <Pressable
                      style={[
                        styles.primaryButton,
                        (!selectedTopic || loading) &&
                          styles.disabledButton,
                      ]}
                      onPress={saveToExistingLesson}
                      disabled={!selectedTopic || loading}
                    >
                      {loading ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text style={styles.primaryButtonText}>
                          Add to selected lesson
                        </Text>
                      )}
                    </Pressable>
                  </>
                )}

                {mode === "improve" && (
                  <>
                    <Text style={styles.sectionTitle}>
                      3. Choose an AI improvement
                    </Text>

                    {improvementOptions.map((option) => (
                      <Pressable
                        key={option.value}
                        style={[
                          styles.actionOption,
                          action === option.value &&
                            styles.selectedItem,
                        ]}
                        onPress={() => {
                          setAction(option.value);
                          setPreview(null);
                        }}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={styles.selectionText}>
                            {option.label}
                          </Text>
                          <Text style={styles.topicStatus}>
                            {option.description}
                          </Text>
                        </View>

                        {action === option.value && (
                          <Text style={styles.check}>✓</Text>
                        )}
                      </Pressable>
                    ))}

                    <Pressable
                      style={[
                        styles.primaryButton,
                        (!selectedTopic || loading || !!preview) &&
                          styles.disabledButton,
                      ]}
                      onPress={generatePreview}
                      disabled={!selectedTopic || loading || !!preview}
                    >
                      {loading ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text style={styles.primaryButtonText}>
                          Generate preview with AI
                        </Text>
                      )}
                    </Pressable>

                    {preview !== null && (
                      <View style={styles.previewSection}>
                        <Text style={styles.sectionTitle}>
                          4. Review improved lesson
                        </Text>

                        <View style={styles.previewCard}>
                          <Text style={styles.previewLabel}>
                            AI-GENERATED PREVIEW
                          </Text>
                          <Text selectable style={styles.previewText}>
                            {preview}
                          </Text>
                        </View>

                        <Text style={styles.helper}>
                          Your original lesson has not been changed yet.
                          Save only when you are satisfied with the preview.
                        </Text>

                        <Pressable
                          style={styles.primaryButton}
                          onPress={saveImprovedLesson}
                          disabled={loading}
                        >
                          {loading ? (
                            <ActivityIndicator color="#FFFFFF" />
                          ) : (
                            <Text style={styles.primaryButtonText}>
                              Save improved lesson
                            </Text>
                          )}
                        </Pressable>

                        <Pressable
                          style={styles.secondaryButton}
                          onPress={() => setPreview(null)}
                          disabled={loading}
                        >
                          <Text style={styles.secondaryButtonText}>
                            Discard preview
                          </Text>
                        </Pressable>
                      </View>
                    )}
                  </>
                )}
              </>
            )}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

function createStyles(
  colors: typeof import("../constants/theme").lightTheme.colors
) {
  return StyleSheet.create({
    openButton: {
      alignSelf: "flex-start",
      marginTop: 10,
      paddingHorizontal: 12,
      paddingVertical: 8,
      borderRadius: 10,
      backgroundColor: colors.input,
      borderWidth: 1,
      borderColor: colors.border,
    },
    openButtonText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "800",
    },
    container: {
      flex: 1,
      backgroundColor: colors.background,
      paddingTop: 55,
    },
    header: {
      paddingHorizontal: 18,
      paddingBottom: 16,
      flexDirection: "row",
      alignItems: "center",
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    title: {
      fontSize: 21,
      fontWeight: "900",
      color: colors.text,
    },
    subtitle: {
      color: colors.textSecondary,
      fontSize: 11,
      marginTop: 4,
    },
    closeButton: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: colors.surface,
      justifyContent: "center",
      alignItems: "center",
    },
    closeText: {
      fontSize: 19,
      color: colors.text,
    },
    tabs: {
      flexDirection: "row",
      paddingHorizontal: 12,
      paddingVertical: 12,
      gap: 7,
    },
    tab: {
      flex: 1,
      borderRadius: 10,
      paddingVertical: 11,
      paddingHorizontal: 5,
      backgroundColor: colors.surface,
      alignItems: "center",
    },
    activeTab: {
      backgroundColor: colors.primary,
    },
    tabText: {
      color: colors.textSecondary,
      fontSize: 10,
      fontWeight: "800",
      textAlign: "center",
    },
    activeTabText: {
      color: "#FFFFFF",
    },
    body: {
      flex: 1,
    },
    bodyContent: {
      padding: 17,
      paddingBottom: 40,
    },
    sectionTitle: {
      fontSize: 15,
      fontWeight: "900",
      color: colors.text,
      marginTop: 15,
      marginBottom: 10,
    },
    selectionList: {
      gap: 8,
    },
    selectionItem: {
      flexDirection: "row",
      alignItems: "center",
      padding: 13,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      backgroundColor: colors.surface,
    },
    selectedItem: {
      borderColor: colors.primary,
      backgroundColor: colors.input,
    },
    selectionText: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "700",
    },
    selectedText: {
      color: colors.primary,
    },
    check: {
      color: colors.primary,
      fontSize: 19,
      fontWeight: "900",
      marginLeft: 10,
    },
    topicStatus: {
      fontSize: 10,
      color: colors.textMuted,
      marginTop: 4,
    },
    textInput: {
      backgroundColor: colors.input,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 13,
      color: colors.text,
      fontSize: 13,
    },
    helper: {
      color: colors.textSecondary,
      fontSize: 11,
      lineHeight: 17,
      marginTop: 10,
      marginBottom: 12,
    },
    emptyText: {
      color: colors.textSecondary,
      backgroundColor: colors.surface,
      borderRadius: 12,
      padding: 14,
      fontSize: 12,
      lineHeight: 18,
    },
    previewCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 14,
      padding: 13,
    },
    previewLabel: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 0.7,
      marginBottom: 9,
    },
    previewText: {
      color: colors.text,
      fontSize: 12,
      lineHeight: 19,
    },
    actionOption: {
      flexDirection: "row",
      alignItems: "center",
      padding: 13,
      marginBottom: 8,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      backgroundColor: colors.surface,
    },
    primaryButton: {
      backgroundColor: colors.primary,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: "center",
      justifyContent: "center",
      marginTop: 13,
    },
    primaryButtonText: {
      color: "#FFFFFF",
      fontSize: 13,
      fontWeight: "900",
    },
    disabledButton: {
      opacity: 0.45,
    },
    secondaryButton: {
      borderRadius: 12,
      paddingVertical: 13,
      alignItems: "center",
      backgroundColor: colors.surface,
      marginTop: 9,
      borderWidth: 1,
      borderColor: colors.border,
    },
    secondaryButtonText: {
      color: colors.text,
      fontSize: 12,
      fontWeight: "800",
    },
    previewSection: {
      marginTop: 12,
    },
    loadingBox: {
      padding: 25,
      alignItems: "center",
      gap: 10,
    },
    muted: {
      color: colors.textSecondary,
      fontSize: 12,
    },
  });
}
