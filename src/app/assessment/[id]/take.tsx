
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

import { useAppTheme } from "../../../services/ThemeContext";
import {
  getAssessmentSubmissions,
  getSavedAssessmentById,
  parseAssessment,
  saveAssessmentSubmission,
  type SavedAssessment,
} from "../../../services/assessmentStorage";
import { getSupabaseSession } from "../../../services/supabaseAuth";

// Use the same backend IP and port configured in assessment-create.tsx.
const BACKEND_URL = "http://192.168.100.24:3000";

type AssessmentItem = {
  id: string;
  type: string;
  prompt: string;
  difficulty: string;
  points: number;
  options?: string[];
  correctAnswer?: number;
  referenceAnswer?: string;
  rubric?: string;
  explanation?: string;
};

type AssessmentData = {
  kind: "quiz" | "assignment";
  title: string;
  course: string;
  topic: string;
  instructions?: string;
  items: AssessmentItem[];
  totalMarks?: number;
};

type QuestionResult = {
  score: number;
  maxScore: number;
  feedback: string;
  strengths?: string[];
  improvements?: string[];
  correctedAnswer?: string;
};

export default function AssessmentTakeScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { theme } = useAppTheme();
  const colors = theme.colors;
  const styles = createStyles(colors);

  const [saved, setSaved] = useState<SavedAssessment | null>(null);
  const [assessment, setAssessment] = useState<AssessmentData | null>(null);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [results, setResults] = useState<Record<string, QuestionResult>>({});
  const [submissionId, setSubmissionId] = useState<number | undefined>();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [grading, setGrading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [pending, setPending] = useState(false);

  const answersRef = useRef<Record<string, unknown>>({});
 const submissionIdRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    let active = true;

    async function loadAssessment() {
      try {
        if (!id) {
          throw new Error("Assessment ID is missing.");
        }

        const result = await getSavedAssessmentById(String(id));

        if (!result) {
          throw new Error("Assessment could not be found.");
        }

        const parsed = parseAssessment<AssessmentData>(result);

        if (!Array.isArray(parsed.items) || !parsed.items.length) {
          throw new Error("This assessment has no questions.");
        }

        const submissions = await getAssessmentSubmissions(result.id);
        const latest = submissions.find(
          (item) =>
            item.status === "in_progress" ||
            item.status === "pending"
        );

        let restoredAnswers: Record<string, unknown> = {};

        if (latest) {
          try {
            restoredAnswers = JSON.parse(latest.answers_json);
          } catch {
            restoredAnswers = {};
          }
        }

        if (active) {
          setSaved(result);
          setAssessment(parsed);
          setAnswers(restoredAnswers);
          answersRef.current = restoredAnswers;
          setSubmissionId(latest?.id);
          submissionIdRef.current = latest?.id;
          setPending(latest?.status === "pending");
        }
      } catch (error) {
        Alert.alert(
          "Unable to load",
          error instanceof Error
            ? error.message
            : "Could not load this assessment.",
          [{ text: "Go Back", onPress: () => router.back() }]
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadAssessment();

    return () => {
      active = false;
    };
  }, [id]);

  async function persistAnswers(
    nextAnswers: Record<string, unknown>
  ) {
    if (!saved || submitted) return;

    try {
      setSaving(true);

      const newId = await saveAssessmentSubmission({
        id: submissionIdRef.current,
        assessmentId: saved.id,
        answers: nextAnswers,
        status: "in_progress",
      });

      submissionIdRef.current = newId;
      setSubmissionId(newId);
    } catch (error) {
      console.error("Unable to save assessment answers:", error);
      Alert.alert(
        "Save error",
        "Your answer could not be saved. Please try again."
      );
    } finally {
      setSaving(false);
    }
  }

  function updateAnswer(itemId: string, value: unknown) {
    const nextAnswers = {
      ...answersRef.current,
      [itemId]: value,
    };

    answersRef.current = nextAnswers;
    setAnswers(nextAnswers);

    void persistAnswers(nextAnswers);
  }

  function getAnswerText(value: unknown): string {
    if (value === undefined || value === null) return "";
    return String(value);
  }

  async function submitAssessment() {
    if (!assessment || !saved || grading || submitted) return;

    const unanswered = assessment.items.filter((item) => {
      const answer = answersRef.current[item.id];

      return (
        answer === undefined ||
        answer === null ||
        String(answer).trim() === ""
      );
    });

    if (unanswered.length > 0) {
      Alert.alert(
        "Incomplete assessment",
        `You still have ${unanswered.length} unanswered question(s). You can submit anyway, but unanswered questions may receive zero marks.`,
        [
          { text: "Continue working", style: "cancel" },
          {
            text: "Submit anyway",
            style: "destructive",
            onPress: () => void gradeAssessment(),
          },
        ]
      );
      return;
    }

    Alert.alert(
      "Submit assessment?",
      "Once submitted, your answers will be evaluated.",
      [
        { text: "Continue working", style: "cancel" },
        {
          text: "Submit",
          onPress: () => void gradeAssessment(),
        },
      ]
    );
  }

  async function gradeAssessment() {
    if (!assessment || !saved) return;

    setGrading(true);

    const finalResults: Record<string, QuestionResult> = {};
    let allGraded = true;

    try {
      const session = await getSupabaseSession();
      const token = session?.access_token;

      for (const item of assessment.items) {
        const answer = answersRef.current[item.id];
        const studentAnswer = getAnswerText(answer);
        const points = Number(item.points) || 0;

        if (!studentAnswer.trim()) {
          finalResults[item.id] = {
            score: 0,
            maxScore: points,
            feedback: "No answer submitted.",
          };
          continue;
        }

        if (item.type === "mcq") {
          const selected = Number(answer);
          const correct = selected === Number(item.correctAnswer);

          finalResults[item.id] = {
            score: correct ? points : 0,
            maxScore: points,
            feedback: correct
              ? "Correct answer!"
              : item.explanation || "This answer is incorrect.",
          };

          continue;
        }

        // Written, coding and scenario questions require online AI grading.
        if (!token) {
          allGraded = false;
          finalResults[item.id] = {
            score: 0,
            maxScore: points,
            feedback: "Awaiting online AI grading. Your answer is saved.",
          };
          continue;
        }

        try {
          const response = await fetch(
            `${BACKEND_URL}/assessments/grade`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify({
                course: assessment.course,
                topic: assessment.topic,
                question: item.prompt,
                studentAnswer,
                referenceAnswer: item.referenceAnswer ?? "",
                rubric: item.rubric ?? "",
                points,
              }),
            }
          );

          const data = await response.json();

          if (!response.ok || !data.result) {
            throw new Error(
              data.error || "AI grading request failed."
            );
          }

          const result = data.result;

          finalResults[item.id] = {
            score: Number(result.score) || 0,
            maxScore: Number(result.maxScore) || points,
            feedback: result.feedback || "Evaluated by AI.",
            strengths: result.strengths || [],
            improvements: result.improvements || [],
            correctedAnswer: result.correctedAnswer || "",
          };
        } catch (error) {
          console.error("AI grading failed:", error);

          allGraded = false;
          finalResults[item.id] = {
            score: 0,
            maxScore: points,
            feedback:
              "AI grading is currently unavailable. Your answer has been saved for later.",
          };
        }
      }

      const totalScore = Object.values(finalResults).reduce(
        (sum, result) => sum + result.score,
        0
      );

      const maxScore = Object.values(finalResults).reduce(
        (sum, result) => sum + result.maxScore,
        0
      );

      const newId = await saveAssessmentSubmission({
        id: submissionIdRef.current,
        assessmentId: saved.id,
        answers: answersRef.current,
        results: finalResults as unknown as Record<string, unknown>,
        status: allGraded ? "graded" : "pending",
        score: totalScore,
        maxScore,
        submittedAt: new Date().toISOString(),
      });

      submissionIdRef.current = newId;
      setSubmissionId(newId);
      setResults(finalResults);
      setPending(!allGraded);
      setSubmitted(true);

      Alert.alert(
        allGraded ? "Assessment completed" : "Answers saved",
        allGraded
          ? `Your score is ${totalScore} out of ${maxScore}.`
          : "Some answers still need online AI grading. Your submission has been saved."
      );
    } catch (error) {
      Alert.alert(
        "Submission error",
        error instanceof Error
          ? error.message
          : "Unable to submit assessment."
      );
    } finally {
      setGrading(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.muted}>Loading your assessment...</Text>
      </View>
    );
  }

  if (!assessment || !saved) {
    return (
      <View style={styles.center}>
        <Text style={styles.heading}>Assessment unavailable</Text>
        <TouchableOpacity
          style={styles.primaryButton}
          onPress={() => router.back()}
        >
          <Text style={styles.primaryButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const totalMarks = assessment.items.reduce(
    (sum, item) => sum + (Number(item.points) || 0),
    0
  );

  const earnedMarks = Object.values(results).reduce(
    (sum, result) => sum + result.score,
    0
  );

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>‹ Assessment Details</Text>
        </TouchableOpacity>

        <Text style={styles.eyebrow}>
          {assessment.kind === "quiz" ? "AI QUIZ" : "AI ASSIGNMENT"}
        </Text>

        <Text style={styles.heading}>{assessment.title}</Text>
        <Text style={styles.muted}>
          {assessment.course} · {assessment.topic}
        </Text>

        <View style={styles.progressCard}>
          <Text style={styles.progressTitle}>
            {submitted ? "Assessment submitted" : "Your assessment"}
          </Text>

          <Text style={styles.progressText}>
            {Object.keys(answers).filter(
              (key) => String(answers[key] ?? "").trim() !== ""
            ).length}{" "}
            of {assessment.items.length} answered
          </Text>

          {saving ? (
            <Text style={styles.savingText}>Saving your answers...</Text>
          ) : (
            <Text style={styles.savingText}>
              Your progress is saved on this device.
            </Text>
          )}
        </View>

        {assessment.instructions ? (
          <View style={styles.instructions}>
            <Text style={styles.sectionTitle}>Instructions</Text>
            <Text style={styles.muted}>
              {assessment.instructions}
            </Text>
          </View>
        ) : null}

        {assessment.items.map((item, index) => {
          const answer = answers[item.id];
          const result = results[item.id];

          return (
            <View
              key={item.id || String(index)}
              style={styles.questionCard}
            >
              <View style={styles.questionHeader}>
                <Text style={styles.questionNumber}>
                  QUESTION {index + 1}
                </Text>
                <Text style={styles.points}>
                  {item.points} marks
                </Text>
              </View>

              <Text style={styles.type}>
                {item.type.replace(/_/g, " ").toUpperCase()}
              </Text>

              <Text style={styles.prompt}>{item.prompt}</Text>

              {item.type === "mcq" &&
              Array.isArray(item.options) ? (
                <View style={styles.options}>
                  {item.options.map((option, optionIndex) => {
                    const selected = Number(answer) === optionIndex;

                    return (
                      <TouchableOpacity
                        key={optionIndex}
                        style={[
                          styles.option,
                          selected && styles.selectedOption,
                        ]}
                        disabled={submitted}
                        onPress={() =>
                          updateAnswer(item.id, optionIndex)
                        }
                        activeOpacity={0.8}
                      >
                        <View
                          style={[
                            styles.optionCircle,
                            selected && styles.selectedCircle,
                          ]}
                        >
                          {selected ? (
                            <View style={styles.optionDot} />
                          ) : null}
                        </View>

                        <Text style={styles.optionText}>
                          {String.fromCharCode(65 + optionIndex)}. {option}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              ) : (
                <TextInput
                  style={styles.answerInput}
                  placeholder={
                    item.type === "code"
                      ? "Write your code here..."
                      : item.type === "scenario"
                        ? "Explain how you would handle this scenario..."
                        : "Write your answer..."
                  }
                  placeholderTextColor={colors.textMuted}
                  multiline
                  textAlignVertical="top"
                  value={getAnswerText(answer)}
                  editable={!submitted}
                  onChangeText={(value) =>
                    updateAnswer(item.id, value)
                  }
                />
              )}

              {submitted && result ? (
                <View style={styles.feedbackCard}>
                  <Text style={styles.feedbackTitle}>
                    {pending && result.feedback.includes("Awaiting")
                      ? "Awaiting grading"
                      : "Evaluation"}
                  </Text>

                  <Text style={styles.feedbackScore}>
                    {result.score} / {result.maxScore} marks
                  </Text>

                  <Text style={styles.feedbackText}>
                    {result.feedback}
                  </Text>

                  {!!result.strengths?.length && (
                    <>
                      <Text style={styles.feedbackSubheading}>
                        Strengths
                      </Text>
                      {result.strengths.map((value, i) => (
                        <Text key={i} style={styles.feedbackText}>
                          • {value}
                        </Text>
                      ))}
                    </>
                  )}

                  {!!result.improvements?.length && (
                    <>
                      <Text style={styles.feedbackSubheading}>
                        Improvements
                      </Text>
                      {result.improvements.map((value, i) => (
                        <Text key={i} style={styles.feedbackText}>
                          • {value}
                        </Text>
                      ))}
                    </>
                  )}

                  {!!result.correctedAnswer && (
                    <>
                      <Text style={styles.feedbackSubheading}>
                        Suggested answer
                      </Text>
                      <Text style={styles.feedbackText}>
                        {result.correctedAnswer}
                      </Text>
                    </>
                  )}
                </View>
              ) : null}
            </View>
          );
        })}

        {submitted ? (
          <View style={styles.resultSummary}>
            <Text style={styles.resultTitle}>
              {pending ? "Submission saved" : "Your final result"}
            </Text>

            <Text style={styles.resultScore}>
              {earnedMarks} / {totalMarks}
            </Text>

            <Text style={styles.muted}>
              {pending
                ? "Some answers are waiting for online AI grading. You can return to this assessment later."
                : `Final score: ${
                    totalMarks
                      ? Math.round((earnedMarks / totalMarks) * 100)
                      : 0
                  }%`}
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => router.replace("/assessment-library" as any)}
            >
              <Text style={styles.primaryButtonText}>
                Back to My Assessments
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity
            style={[
              styles.primaryButton,
              grading && styles.disabledButton,
            ]}
            disabled={grading || saving}
            onPress={submitAssessment}
            activeOpacity={0.85}
          >
            {grading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.primaryButtonText}>
                Submit Assessment
              </Text>
            )}
          </TouchableOpacity>
        )}

        <View style={{ height: 35 }} />
      </ScrollView>
    </View>
  );
}

function createStyles(
  colors: typeof import("../../../constants/theme").lightTheme.colors
) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 19,
      paddingTop: 48,
      paddingBottom: 30,
    },
    center: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.background,
      padding: 25,
    },
    backButton: {
      marginBottom: 20,
      alignSelf: "flex-start",
    },
    backText: {
      color: colors.primary,
      fontWeight: "800",
      fontSize: 13,
    },
    eyebrow: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "900",
      letterSpacing: 1.2,
      marginBottom: 7,
    },
    heading: {
      color: colors.text,
      fontSize: 24,
      fontWeight: "900",
    },
    muted: {
      color: colors.textSecondary,
      fontSize: 12,
      lineHeight: 19,
      marginTop: 6,
    },
    progressCard: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 15,
      padding: 15,
      marginVertical: 19,
    },
    progressTitle: {
      color: colors.text,
      fontWeight: "900",
      fontSize: 14,
    },
    progressText: {
      color: colors.primary,
      fontSize: 12,
      fontWeight: "800",
      marginTop: 7,
    },
    savingText: {
      color: colors.textSecondary,
      fontSize: 10,
      marginTop: 6,
    },
    instructions: {
      backgroundColor: colors.surface,
      borderRadius: 14,
      padding: 14,
      marginBottom: 15,
    },
    sectionTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "900",
    },
    questionCard: {
      backgroundColor: colors.surface,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 15,
      marginBottom: 13,
    },
    questionHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
    },
    questionNumber: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "900",
    },
    points: {
      color: colors.success,
      fontSize: 11,
      fontWeight: "800",
    },
    type: {
      color: colors.textSecondary,
      fontSize: 9,
      fontWeight: "800",
      marginTop: 11,
    },
    prompt: {
      color: colors.text,
      fontSize: 13,
      lineHeight: 21,
      fontWeight: "600",
      marginTop: 9,
      marginBottom: 13,
    },
    options: {
      gap: 9,
    },
    option: {
      flexDirection: "row",
      alignItems: "center",
      padding: 12,
      borderRadius: 11,
      backgroundColor: colors.surfaceSecondary,
      borderWidth: 1,
      borderColor: colors.border,
    },
    selectedOption: {
      borderColor: colors.primary,
      backgroundColor: colors.surfaceSecondary,
    },
    optionCircle: {
      width: 19,
      height: 19,
      borderRadius: 10,
      borderWidth: 1.5,
      borderColor: colors.textMuted,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 10,
    },
    selectedCircle: {
      borderColor: colors.primary,
    },
    optionDot: {
      width: 9,
      height: 9,
      borderRadius: 5,
      backgroundColor: colors.primary,
    },
    optionText: {
      color: colors.text,
      fontSize: 11,
      flex: 1,
      lineHeight: 17,
    },
    answerInput: {
      minHeight: 125,
      backgroundColor: colors.surfaceSecondary,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 13,
      color: colors.text,
      fontSize: 12,
      lineHeight: 19,
    },
    feedbackCard: {
      marginTop: 15,
      padding: 12,
      borderRadius: 12,
      backgroundColor: colors.surfaceSecondary,
    },
    feedbackTitle: {
      color: colors.primary,
      fontWeight: "900",
      fontSize: 12,
    },
    feedbackScore: {
      color: colors.success,
      fontSize: 14,
      fontWeight: "900",
      marginTop: 6,
    },
    feedbackText: {
      color: colors.text,
      fontSize: 11,
      lineHeight: 18,
      marginTop: 7,
    },
    feedbackSubheading: {
      color: colors.text,
      fontSize: 11,
      fontWeight: "900",
      marginTop: 10,
    },
    resultSummary: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 16,
      padding: 18,
      marginTop: 7,
      alignItems: "center",
    },
    resultTitle: {
      color: colors.text,
      fontSize: 17,
      fontWeight: "900",
    },
    resultScore: {
      color: colors.primary,
      fontSize: 30,
      fontWeight: "900",
      marginVertical: 8,
    },
    primaryButton: {
      backgroundColor: colors.primary,
      borderRadius: 13,
      padding: 16,
      alignItems: "center",
      marginTop: 18,
    },
    primaryButtonText: {
      color: "#FFFFFF",
      fontSize: 13,
      fontWeight: "900",
    },
    disabledButton: {
      opacity: 0.6,
    },
  });
}
