
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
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
  getAllTopics,
  getQuizQuestions,
  saveQuizAttempt,
  type QuizQuestion,
  type Topic,
} from "../services/database";

type QuizMode = "quick" | "custom" | "exam";

export default function QuizScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    mode?: string;
    topicId?: string;
  }>();

  const mode: QuizMode =
    params.mode === "custom" || params.mode === "exam"
      ? params.mode
      : "quick";

  const requestedTopicId = params.topicId
    ? Number(params.topicId)
    : undefined;

  const { theme } = useAppTheme();
  const colors = theme.colors;
  const styles = createStyles(colors);

  const [topics, setTopics] = useState<Topic[]>([]);
  const [selectedTopicId, setSelectedTopicId] = useState<number | undefined>(
    requestedTopicId
  );

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);

  const [score, setScore] = useState(0);
  const scoreRef = useRef(0);

  // Prevents multiple simultaneous result saves.
  const finishStartedRef = useRef(false);

  const [loading, setLoading] = useState(true);
  const [started, setStarted] = useState(false);
  const [finished, setFinished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resultSaved, setResultSaved] = useState(false);

  const [secondsLeft, setSecondsLeft] = useState(600);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [saveError, setSaveError] = useState("");

  const isExam = mode === "exam";
  const isCustom = mode === "custom";

  const questionLimit = isExam ? 10 : isCustom ? 10 : 5;

  // Load topics and quiz questions.
  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const savedTopics = await getAllTopics();

        if (!active) return;

        setTopics(savedTopics);

        if (!isCustom || requestedTopicId) {
          const list = await getQuizQuestions(
            requestedTopicId,
            questionLimit
          );

          if (!active) return;

          setQuestions(list);
          setStarted(list.length > 0);
          setStartedAt(list.length > 0 ? Date.now() : null);

          if (list.length === 0) {
            setSaveError(
              "No quiz questions are available yet. Add questions to your topics and try again."
            );
          }
        }
      } catch (error) {
        console.error("Failed to load quiz:", error);

        if (active) {
          setSaveError("Unable to load quiz questions. Please try again.");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [isCustom, requestedTopicId, questionLimit]);

  // Keep the score ref synchronized with the displayed score.
  useEffect(() => {
    scoreRef.current = score;
  }, [score]);

  // Finish and save the quiz result.
  async function finishQuiz(finalScore = scoreRef.current) {
    if (finishStartedRef.current || saving || resultSaved) {
      return;
    }

    finishStartedRef.current = true;

    setFinished(true);
    setSaving(true);
    setSaveError("");

    try {
      const duration = startedAt
        ? Math.max(
            0,
            Math.round((Date.now() - startedAt) / 1000)
          )
        : 0;

      const topicId =
        requestedTopicId ??
        (isCustom ? selectedTopicId ?? null : null);

      await saveQuizAttempt(
        topicId,
        finalScore,
        questions.length,
        duration
      );

      setResultSaved(true);
    } catch (error) {
      console.error("Could not save quiz result:", error);

      setSaveError(
        "Your result could not be saved. Check your device storage and try again."
      );

      // Allow the user to retry saving.
      finishStartedRef.current = false;
    } finally {
      setSaving(false);
    }
  }

  // Exam timer.
  useEffect(() => {
    if (!isExam || !started || finished || resultSaved) {
      return;
    }

    const timer = setInterval(() => {
      setSecondsLeft((current) => {
        if (current <= 1) {
          clearInterval(timer);
          void finishQuiz(scoreRef.current);
          return 0;
        }

        return current - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [isExam, started, finished, resultSaved]);

  const currentQuestion = questions[questionIndex];

  const progress = questions.length
    ? (
        (questionIndex + (selectedAnswer !== null ? 1 : 0)) /
        questions.length
      ) * 100
    : 0;

  const timerText = useMemo(() => {
    const minutes = Math.floor(secondsLeft / 60);
    const seconds = secondsLeft % 60;

    return `${String(minutes).padStart(2, "0")}:${String(
      seconds
    ).padStart(2, "0")}`;
  }, [secondsLeft]);

  // Start a custom topic quiz.
  async function startSelectedQuiz() {
    if (!selectedTopicId || loading) return;

    setLoading(true);
    setSaveError("");

    try {
      const list = await getQuizQuestions(
        selectedTopicId,
        questionLimit
      );

      if (list.length === 0) {
        setStarted(false);
        setQuestions([]);
        setSaveError(
          "This topic does not have any quiz questions yet. Add questions before starting."
        );
        return;
      }

      finishStartedRef.current = false;
      scoreRef.current = 0;

      setQuestions(list);
      setQuestionIndex(0);
      setSelectedAnswer(null);
      setScore(0);

      setFinished(false);
      setSaving(false);
      setResultSaved(false);

      setSecondsLeft(600);
      setStartedAt(Date.now());

      setStarted(true);
    } catch (error) {
      console.error("Could not start selected quiz:", error);

      setSaveError("Unable to start this quiz. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // Select an answer.
  function chooseAnswer(index: number) {
    if (
      selectedAnswer !== null ||
      !currentQuestion ||
      finished
    ) {
      return;
    }

    setSelectedAnswer(index);

    if (index === currentQuestion.correct_answer) {
      // Update the ref immediately to prevent timer/finish race conditions.
      scoreRef.current += 1;

      setScore((current) => current + 1);
    }
  }

  // Move to the next question or finish the quiz.
  async function goNext() {
    if (selectedAnswer === null || !currentQuestion || saving) {
      return;
    }

    if (questionIndex + 1 >= questions.length) {
      await finishQuiz(scoreRef.current);
      return;
    }

    setQuestionIndex((current) => current + 1);
    setSelectedAnswer(null);
  }

  const title = isExam
    ? "Exam Mode"
    : isCustom
      ? "Custom Quiz"
      : "Quick Quiz";

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <TouchableOpacity
          style={styles.back}
          onPress={() => router.back()}
        >
          <Text style={styles.backText}>‹ Back</Text>
        </TouchableOpacity>

        <Text style={styles.eyebrow}>TEST YOUR KNOWLEDGE</Text>
        <Text style={styles.title}>{title}</Text>

        {isExam && started && !finished && (
          <View style={styles.timerCard}>
            <Text style={styles.timerLabel}>TIME REMAINING</Text>
            <Text style={styles.timer}>{timerText}</Text>
          </View>
        )}

        {loading ? (
          <ActivityIndicator
            color={colors.primary}
            size="large"
          />
        ) : finished ? (
          <View style={styles.resultCard}>
            <Text style={styles.resultEmoji}>
              {questions.length && score / questions.length >= 0.7
                ? "🏆"
                : "💪"}
            </Text>

            <Text style={styles.resultTitle}>
              Quiz completed!
            </Text>

            <Text style={styles.resultScore}>
              {score} / {questions.length}
            </Text>

            <Text style={styles.resultPercent}>
              {questions.length
                ? Math.round((score / questions.length) * 100)
                : 0}
              % correct
            </Text>

            <Text style={styles.resultMessage}>
              {score === questions.length
                ? "Perfect score. Excellent work!"
                : "Review the explanations and keep practicing."}
            </Text>

            {saving && (
              <View style={styles.savingRow}>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.savingText}>
                  Saving your result...
                </Text>
              </View>
            )}

            {!!saveError && (
              <Text style={styles.error}>{saveError}</Text>
            )}

            {resultSaved && (
              <Text style={styles.savedText}>
                Your result has been saved on this device.
              </Text>
            )}

            {!saving && (
              <>
                {!!saveError && !resultSaved && (
                  <TouchableOpacity
                    style={styles.primaryButton}
                    onPress={() => finishQuiz(scoreRef.current)}
                  >
                    <Text style={styles.primaryButtonText}>
                      Retry Saving Result
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  style={[
                    styles.primaryButton,
                    styles.secondaryAction,
                  ]}
                  onPress={() =>
                    router.replace("/(tabs)/practice" as any)
                  }
                >
                  <Text style={styles.primaryButtonText}>
                    Back to Practice
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        ) : isCustom && !started ? (
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>Choose a topic</Text>

            <Text style={styles.panelSubtitle}>
              Select one topic for a focused quiz.
            </Text>

            {topics.map((topic) => (
              <TouchableOpacity
                key={topic.id}
                style={[
                  styles.topicChoice,
                  selectedTopicId === topic.id &&
                    styles.topicChoiceSelected,
                ]}
                onPress={() => {
                  setSelectedTopicId(topic.id);
                  setSaveError("");
                }}
              >
                <Text style={styles.topicChoiceText}>
                  {topic.title}
                </Text>

                <Text style={styles.choiceMark}>
                  {selectedTopicId === topic.id ? "✓" : "○"}
                </Text>
              </TouchableOpacity>
            ))}

            {!!saveError && (
              <Text style={styles.error}>{saveError}</Text>
            )}

            {topics.length === 0 && (
              <Text style={styles.panelSubtitle}>
                No topics are available. Create a course and lesson first.
              </Text>
            )}

            <TouchableOpacity
              style={[
                styles.primaryButton,
                (!selectedTopicId || loading) &&
                  styles.disabledButton,
              ]}
              disabled={!selectedTopicId || loading}
              onPress={startSelectedQuiz}
            >
              <Text style={styles.primaryButtonText}>
                Start Custom Quiz
              </Text>
            </TouchableOpacity>
          </View>
        ) : !questions.length ? (
          <View style={styles.panel}>
            <Text style={styles.panelTitle}>
              No quiz questions available
            </Text>

            <Text style={styles.panelSubtitle}>
              {saveError ||
                "The local question bank has not been loaded yet. Add quiz questions and try again."}
            </Text>
          </View>
        ) : currentQuestion ? (
          <>
            <View style={styles.progressHeader}>
              <Text style={styles.questionCount}>
                Question {questionIndex + 1} of {questions.length}
              </Text>

              <Text style={styles.scoreLabel}>
                Score: {score}
              </Text>
            </View>

            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${progress}%` },
                ]}
              />
            </View>

            <View style={styles.questionCard}>
              <Text style={styles.topicTag}>
                {currentQuestion.topic_title}
              </Text>

              <Text style={styles.questionText}>
                {currentQuestion.question}
              </Text>

              {currentQuestion.options.map((option, index) => {
                const selected = selectedAnswer === index;

                const correct =
                  selectedAnswer !== null &&
                  index === currentQuestion.correct_answer;

                const wrong =
                  selected &&
                  index !== currentQuestion.correct_answer;

                return (
                  <TouchableOpacity
                    key={`${currentQuestion.id}-${index}`}
                    style={[
                      styles.option,
                      selected && styles.optionSelected,
                      correct && styles.optionCorrect,
                      wrong && styles.optionWrong,
                    ]}
                    onPress={() => chooseAnswer(index)}
                    disabled={selectedAnswer !== null || finished}
                    activeOpacity={0.8}
                  >
                    <Text style={styles.optionLetter}>
                      {String.fromCharCode(65 + index)}
                    </Text>

                    <Text style={styles.optionText}>
                      {option}
                    </Text>

                    {correct && (
                      <Text style={styles.answerMark}>✓</Text>
                    )}

                    {wrong && (
                      <Text style={styles.answerMark}>✕</Text>
                    )}
                  </TouchableOpacity>
                );
              })}

              {selectedAnswer !== null && (
                <View style={styles.explanation}>
                  <Text style={styles.explanationTitle}>
                    {selectedAnswer === currentQuestion.correct_answer
                      ? "Correct answer!"
                      : "Not quite. Here's why:"}
                  </Text>

                  <Text style={styles.explanationText}>
                    {currentQuestion.explanation}
                  </Text>
                </View>
              )}
            </View>

            <TouchableOpacity
              style={[
                styles.primaryButton,
                (selectedAnswer === null || saving) &&
                  styles.disabledButton,
              ]}
              disabled={selectedAnswer === null || saving}
              onPress={goNext}
            >
              <Text style={styles.primaryButtonText}>
                {questionIndex + 1 === questions.length
                  ? "Finish Quiz"
                  : "Next Question"}
              </Text>
            </TouchableOpacity>
          </>
        ) : null}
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
      padding: 22,
      paddingTop: 52,
      paddingBottom: 35,
      flexGrow: 1,
    },

    back: {
      alignSelf: "flex-start",
      paddingVertical: 9,
      marginBottom: 22,
    },

    backText: {
      color: colors.primary,
      fontWeight: "800",
      fontSize: 14,
    },

    eyebrow: {
      color: colors.primary,
      fontWeight: "800",
      fontSize: 10,
      letterSpacing: 1.3,
    },

    title: {
      color: colors.text,
      fontWeight: "900",
      fontSize: 28,
      marginTop: 5,
      marginBottom: 20,
    },

    timerCard: {
      backgroundColor: colors.surfaceSecondary,
      borderRadius: 14,
      padding: 12,
      marginBottom: 15,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },

    timerLabel: {
      color: colors.textSecondary,
      fontWeight: "800",
      fontSize: 10,
    },

    timer: {
      color: colors.danger,
      fontWeight: "900",
      fontSize: 19,
    },

    progressHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 9,
    },

    questionCount: {
      color: colors.textSecondary,
      fontSize: 12,
      fontWeight: "700",
    },

    scoreLabel: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "900",
    },

    progressTrack: {
      height: 7,
      borderRadius: 10,
      backgroundColor: colors.surfaceSecondary,
      overflow: "hidden",
      marginBottom: 16,
    },

    progressFill: {
      height: "100%",
      backgroundColor: colors.primary,
    },

    questionCard: {
      backgroundColor: colors.surface,
      borderRadius: 19,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 17,
      marginBottom: 17,
    },

    topicTag: {
      color: colors.primary,
      fontWeight: "800",
      fontSize: 10,
      marginBottom: 13,
    },

    questionText: {
      color: colors.text,
      fontSize: 18,
      lineHeight: 26,
      fontWeight: "800",
      marginBottom: 18,
    },

    option: {
      minHeight: 52,
      flexDirection: "row",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 13,
      paddingHorizontal: 12,
      marginBottom: 10,
      backgroundColor: colors.background,
    },

    optionSelected: {
      borderColor: colors.primary,
    },

    optionCorrect: {
      borderColor: colors.success,
      backgroundColor: colors.surfaceSecondary,
    },

    optionWrong: {
      borderColor: colors.danger,
    },

    optionLetter: {
      width: 27,
      height: 27,
      overflow: "hidden",
      textAlign: "center",
      textAlignVertical: "center",
      borderRadius: 14,
      backgroundColor: colors.surfaceSecondary,
      color: colors.primary,
      fontWeight: "900",
      marginRight: 10,
      paddingTop: 5,
    },

    optionText: {
      color: colors.text,
      fontSize: 13,
      flex: 1,
    },

    answerMark: {
      color: colors.success,
      fontSize: 17,
      fontWeight: "900",
    },

    explanation: {
      backgroundColor: colors.surfaceSecondary,
      borderRadius: 12,
      padding: 13,
      marginTop: 5,
    },

    explanationTitle: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "900",
      marginBottom: 5,
    },

    explanationText: {
      color: colors.text,
      fontSize: 12,
      lineHeight: 19,
    },

    primaryButton: {
      minHeight: 52,
      borderRadius: 14,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 16,
    },

    primaryButtonText: {
      color: "#FFFFFF",
      fontWeight: "900",
      fontSize: 14,
    },

    disabledButton: {
      opacity: 0.45,
    },

    panel: {
      backgroundColor: colors.surface,
      borderRadius: 18,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 17,
    },

    panelTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: "900",
    },

    panelSubtitle: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 18,
      marginTop: 6,
      marginBottom: 14,
    },

    topicChoice: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 13,
      marginBottom: 9,
    },

    topicChoiceSelected: {
      borderColor: colors.primary,
      backgroundColor: colors.surfaceSecondary,
    },

    topicChoiceText: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "700",
    },

    choiceMark: {
      color: colors.primary,
      fontWeight: "900",
      fontSize: 16,
    },

    resultCard: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 22,
      alignItems: "center",
      marginTop: 10,
    },

    resultEmoji: {
      fontSize: 48,
    },

    resultTitle: {
      color: colors.text,
      fontSize: 21,
      fontWeight: "900",
      marginTop: 12,
    },

    resultScore: {
      color: colors.primary,
      fontSize: 42,
      fontWeight: "900",
      marginTop: 8,
    },

    resultPercent: {
      color: colors.success,
      fontWeight: "900",
      fontSize: 15,
      marginTop: 3,
    },

    resultMessage: {
      color: colors.textSecondary,
      fontSize: 12,
      marginTop: 12,
      textAlign: "center",
    },

    savingRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 9,
      marginTop: 15,
    },

    savingText: {
      color: colors.textSecondary,
      fontSize: 12,
    },

    savedText: {
      color: colors.textSecondary,
      fontSize: 11,
      marginVertical: 13,
    },

    error: {
      color: colors.danger,
      fontSize: 11,
      marginTop: 10,
      marginBottom: 12,
      textAlign: "center",
    },

    secondaryAction: {
      marginTop: 12,
      backgroundColor: colors.surfaceSecondary,
    },
  });
}
