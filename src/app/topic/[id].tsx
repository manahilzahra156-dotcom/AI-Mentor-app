
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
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
  getTopicById,
  setTopicCompleted,
  type Topic,
} from "../../services/database";

type MarkdownBlock =
  | { type: "heading"; level: number; text: string }
  | { type: "paragraph"; text: string }
  | { type: "bullet"; text: string }
  | { type: "numbered"; number: string; text: string }
  | { type: "code"; text: string; language: string }
  | { type: "quote"; text: string }
  | { type: "divider" };

function parseMarkdown(content: string): MarkdownBlock[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];

  let paragraph: string[] = [];
  let codeLines: string[] = [];
  let insideCode = false;
  let codeLanguage = "";

  function flushParagraph() {
    if (paragraph.length) {
      blocks.push({
        type: "paragraph",
        text: paragraph.join(" "),
      });
      paragraph = [];
    }
  }

  for (const line of lines) {
    const trimmed = line.trim();

    if (trimmed.startsWith("```")) {
      if (insideCode) {
        blocks.push({
          type: "code",
          text: codeLines.join("\n"),
          language: codeLanguage,
        });

        codeLines = [];
        codeLanguage = "";
        insideCode = false;
      } else {
        flushParagraph();
        insideCode = true;
        codeLanguage = trimmed.slice(3).trim();
      }

      continue;
    }

    if (insideCode) {
      codeLines.push(line);
      continue;
    }

    if (!trimmed) {
      flushParagraph();
      continue;
    }

    const heading = trimmed.match(/^(#{1,3})\s+(.+)$/);

    if (heading) {
      flushParagraph();
      blocks.push({
        type: "heading",
        level: heading[1].length,
        text: heading[2],
      });
      continue;
    }

    if (/^(-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
      flushParagraph();
      blocks.push({ type: "divider" });
      continue;
    }

    if (trimmed.startsWith("> ")) {
      flushParagraph();
      blocks.push({
        type: "quote",
        text: trimmed.slice(2),
      });
      continue;
    }

    const bullet = trimmed.match(/^[-*+]\s+(.+)$/);

    if (bullet) {
      flushParagraph();
      blocks.push({
        type: "bullet",
        text: bullet[1],
      });
      continue;
    }

    const numbered = trimmed.match(/^(\d+)\.\s+(.+)$/);

    if (numbered) {
      flushParagraph();
      blocks.push({
        type: "numbered",
        number: numbered[1],
        text: numbered[2],
      });
      continue;
    }

    paragraph.push(trimmed);
  }

  flushParagraph();

  if (insideCode) {
    blocks.push({
      type: "code",
      text: codeLines.join("\n"),
      language: codeLanguage,
    });
  }

  return blocks;
}

function renderInline(text: string, styles: ReturnType<typeof createStyles>) {
  const parts = text.split(
    /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|`[^`]+`)/g
  );

  return parts.map((part, index) => {
    if (
      (part.startsWith("**") && part.endsWith("**")) ||
      (part.startsWith("__") && part.endsWith("__"))
    ) {
      return (
        <Text key={index} style={styles.boldText}>
          {part.slice(2, -2)}
        </Text>
      );
    }

    if (
      (part.startsWith("*") && part.endsWith("*")) ||
      (part.startsWith("_") && part.endsWith("_"))
    ) {
      return (
        <Text key={index} style={styles.italicText}>
          {part.slice(1, -1)}
        </Text>
      );
    }

    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <Text key={index} style={styles.inlineCode}>
          {part.slice(1, -1)}
        </Text>
      );
    }

    return <Text key={index}>{part}</Text>;
  });
}

function MarkdownContent({
  content,
  styles,
}: {
  content: string;
  styles: ReturnType<typeof createStyles>;
}) {
  const blocks = parseMarkdown(content);

  if (!content.trim()) {
    return (
      <Text style={styles.lessonText}>
        Lesson content is not available yet.
      </Text>
    );
  }

  return (
    <View>
      {blocks.map((block, index) => {
        if (block.type === "heading") {
          return (
            <Text
              key={index}
              style={
                block.level === 1
                  ? styles.headingOne
                  : block.level === 2
                    ? styles.headingTwo
                    : styles.headingThree
              }
            >
              {renderInline(block.text, styles)}
            </Text>
          );
        }

        if (block.type === "paragraph") {
          return (
            <Text key={index} style={styles.lessonText}>
              {renderInline(block.text, styles)}
            </Text>
          );
        }

        if (block.type === "bullet") {
          return (
            <View key={index} style={styles.listRow}>
              <Text style={styles.bulletMarker}>•</Text>
              <Text style={styles.listText}>
                {renderInline(block.text, styles)}
              </Text>
            </View>
          );
        }

        if (block.type === "numbered") {
          return (
            <View key={index} style={styles.listRow}>
              <Text style={styles.numberMarker}>
                {block.number}.
              </Text>
              <Text style={styles.listText}>
                {renderInline(block.text, styles)}
              </Text>
            </View>
          );
        }

        if (block.type === "quote") {
          return (
            <View key={index} style={styles.quoteBox}>
              <Text style={styles.quoteText}>
                {renderInline(block.text, styles)}
              </Text>
            </View>
          );
        }

        if (block.type === "code") {
          return (
            <View key={index} style={styles.codeContainer}>
              {!!block.language && (
                <Text style={styles.codeLanguage}>
                  {block.language.toUpperCase()}
                </Text>
              )}

              <ScrollView horizontal showsHorizontalScrollIndicator>
                <Text style={styles.codeText}>
                  {block.text}
                </Text>
              </ScrollView>
            </View>
          );
        }

        if (block.type === "divider") {
          return <View key={index} style={styles.markdownDivider} />;
        }

        return null;
      })}
    </View>
  );
}

export default function TopicDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [topic, setTopic] = useState<Topic | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [saving, setSaving] = useState(false);

  const { theme } = useAppTheme();
  const colors = theme.colors;
  const styles = createStyles(colors);

  useEffect(() => {
    let isMounted = true;

    async function loadTopic() {
      try {
        setLoading(true);
        setError(false);

        const topicId = Number(id);

        if (!Number.isInteger(topicId) || topicId <= 0) {
          throw new Error("Invalid topic ID.");
        }

        const savedTopic = await getTopicById(topicId);

        if (!savedTopic) {
          throw new Error("Topic not found.");
        }

        if (isMounted) {
          setTopic(savedTopic);
        }
      } catch (err) {
        console.error("Failed to load topic:", err);

        if (isMounted) {
          setError(true);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadTopic();

    return () => {
      isMounted = false;
    };
  }, [id]);

  async function handleComplete() {
    if (!topic || saving) return;

    try {
      setSaving(true);

      const newCompletedStatus = topic.completed !== 1;

      await setTopicCompleted(topic.id, newCompletedStatus);

      setTopic({
        ...topic,
        completed: newCompletedStatus ? 1 : 0,
      });
    } catch (err) {
      console.error("Failed to update topic:", err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
          activeOpacity={0.7}
        >
          <Text style={styles.backText}>‹  Back to Learn</Text>
        </TouchableOpacity>

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.description}>Loading lesson...</Text>
          </View>
        ) : error || !topic ? (
          <View style={styles.center}>
            <Text style={styles.title}>Lesson not found</Text>
            <Text style={styles.description}>
              This topic could not be loaded from your local database.
            </Text>

            <TouchableOpacity
              style={styles.button}
              onPress={() => router.back()}
            >
              <Text style={styles.buttonText}>Go Back</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.headerIcon}>
              <Text style={styles.headerEmoji}>📘</Text>
            </View>

            <Text style={styles.eyebrow}>YOUR LEARNING SPACE</Text>

            <Text style={styles.title}>{topic.title}</Text>

            <View style={styles.statusCard}>
              <Text style={styles.statusLabel}>LESSON STATUS</Text>

              <Text
                style={[
                  styles.statusValue,
                  {
                    color:
                      topic.completed === 1
                        ? colors.success
                        : colors.warning,
                  },
                ]}
              >
                {topic.completed === 1
                  ? "✓ Completed"
                  : "○ Not completed"}
              </Text>
            </View>

            <View style={styles.lessonCard}>
              <Text style={styles.sectionTitle}>Lesson Content</Text>

              <MarkdownContent
                content={topic.content ?? ""}
                styles={styles}
              />
            </View>

            <TouchableOpacity
              style={[
                styles.button,
                topic.completed === 1 && styles.completedButton,
              ]}
              onPress={handleComplete}
              disabled={saving}
              activeOpacity={0.8}
            >
              {saving ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.buttonText}>
                  {topic.completed === 1
                    ? "Mark as Not Completed"
                    : "✓ Mark as Completed"}
                </Text>
              )}
            </TouchableOpacity>
          </>
        )}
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
      padding: 22,
      paddingTop: 55,
      paddingBottom: 40,
      flexGrow: 1,
    },
    backButton: {
      alignSelf: "flex-start",
      paddingVertical: 10,
      marginBottom: 25,
    },
    backText: {
      fontSize: 15,
      fontWeight: "700",
      color: colors.primary,
    },
    headerIcon: {
      width: 65,
      height: 65,
      borderRadius: 20,
      backgroundColor: colors.primaryLight,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 20,
    },
    headerEmoji: {
      fontSize: 32,
    },
    eyebrow: {
      fontSize: 11,
      fontWeight: "800",
      letterSpacing: 1.3,
      color: colors.primary,
      marginBottom: 8,
    },
    title: {
      fontSize: 29,
      fontWeight: "900",
      color: colors.text,
      marginBottom: 20,
    },
    statusCard: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 17,
      marginBottom: 18,
    },
    statusLabel: {
      fontSize: 10,
      fontWeight: "800",
      color: colors.textSecondary,
      marginBottom: 8,
    },
    statusValue: {
      fontSize: 15,
      fontWeight: "800",
    },
    lessonCard: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 20,
      marginBottom: 22,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: "800",
      color: colors.text,
      marginBottom: 18,
    },
    lessonText: {
      fontSize: 15,
      lineHeight: 25,
      color: colors.textSecondary,
      marginBottom: 14,
    },
    headingOne: {
      fontSize: 23,
      lineHeight: 31,
      fontWeight: "900",
      color: colors.text,
      marginTop: 12,
      marginBottom: 13,
    },
    headingTwo: {
      fontSize: 19,
      lineHeight: 27,
      fontWeight: "800",
      color: colors.text,
      marginTop: 12,
      marginBottom: 10,
    },
    headingThree: {
      fontSize: 16,
      lineHeight: 24,
      fontWeight: "800",
      color: colors.primary,
      marginTop: 10,
      marginBottom: 8,
    },
    boldText: {
      fontWeight: "900",
      color: colors.text,
    },
    italicText: {
      fontStyle: "italic",
    },
    inlineCode: {
      fontFamily: "monospace",
      color: colors.primary,
      backgroundColor: colors.surfaceSecondary,
      fontSize: 13,
    },
    listRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      marginBottom: 10,
      paddingLeft: 3,
    },
    bulletMarker: {
      color: colors.primary,
      fontSize: 19,
      lineHeight: 24,
      width: 22,
    },
    numberMarker: {
      color: colors.primary,
      fontSize: 14,
      fontWeight: "800",
      width: 25,
      lineHeight: 24,
    },
    listText: {
      flex: 1,
      color: colors.textSecondary,
      fontSize: 14,
      lineHeight: 24,
    },
    quoteBox: {
      borderLeftWidth: 3,
      borderLeftColor: colors.primary,
      backgroundColor: colors.surfaceSecondary,
      padding: 13,
      marginBottom: 14,
      borderRadius: 8,
    },
    quoteText: {
      color: colors.textSecondary,
      fontSize: 14,
      lineHeight: 23,
      fontStyle: "italic",
    },
    codeContainer: {
     backgroundColor: colors.surfaceElevated,
      borderRadius: 12,
      padding: 14,
      marginVertical: 10,
    },
    codeLanguage: {
      color: "#C4B5FD",
      fontSize: 10,
      fontWeight: "800",
      letterSpacing: 1,
      marginBottom: 10,
    },
    codeText: {
      color: "#E9DDFF",
      fontFamily: "monospace",
      fontSize: 13,
      lineHeight: 22,
    },
    markdownDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 17,
    },
    description: {
      fontSize: 14,
      lineHeight: 22,
      color: colors.textSecondary,
      marginTop: 12,
      textAlign: "center",
    },
    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 25,
    },
    button: {
      minHeight: 53,
      borderRadius: 15,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 18,
    },
    completedButton: {
      backgroundColor: colors.success,
    },
    buttonText: {
      color: "#FFFFFF",
      fontSize: 14,
      fontWeight: "800",
    },
  });
}
