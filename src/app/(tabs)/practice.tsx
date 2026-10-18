import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

export default function PracticeScreen() {
  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Practice</Text>
            <Text style={styles.subtitle}>
              Improve your weak areas
            </Text>
          </View>

          <View style={styles.headerIcon}>
            <Text>📝</Text>
          </View>
        </View>

        {/* Today's Practice */}
        <View style={styles.practiceBanner}>
          <View style={styles.bannerText}>
            <Text style={styles.bannerTitle}>
              Today's Practice
            </Text>

            <Text style={styles.bannerSubtitle}>
              Complete 10 questions to reach your daily goal.
            </Text>

            <View style={styles.bannerProgressBackground}>
              <View style={styles.bannerProgressFill} />
            </View>

            <Text style={styles.bannerProgressText}>
              4 / 10 questions completed
            </Text>
          </View>

          <Text style={styles.targetIcon}>🎯</Text>
        </View>

        {/* Weak Topics */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Practice Weak Topics</Text>
          <Text style={styles.seeAll}>See All</Text>
        </View>

        {/* Functions */}
        <View style={styles.topicCard}>
          <View style={[styles.topicIcon, styles.redBackground]}>
            <Text>ƒ</Text>
          </View>

          <View style={styles.topicInfo}>
            <Text style={styles.topicTitle}>Python Functions</Text>
            <Text style={styles.topicSubtitle}>
              Mastery: 35% • Needs improvement
            </Text>

            <View style={styles.progressBackground}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: "35%",
                    backgroundColor: "#E85D75",
                  },
                ]}
              />
            </View>
          </View>

          <TouchableOpacity style={styles.practiceButton}>
            <Text style={styles.practiceButtonText}>
              Practice
            </Text>
          </TouchableOpacity>
        </View>

        {/* Binary Trees */}
        <View style={styles.topicCard}>
          <View style={[styles.topicIcon, styles.orangeBackground]}>
            <Text>🌳</Text>
          </View>

          <View style={styles.topicInfo}>
            <Text style={styles.topicTitle}>Binary Trees</Text>
            <Text style={styles.topicSubtitle}>
              Mastery: 32% • Needs improvement
            </Text>

            <View style={styles.progressBackground}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: "32%",
                    backgroundColor: "#F4A340",
                  },
                ]}
              />
            </View>
          </View>

          <TouchableOpacity style={styles.practiceButton}>
            <Text style={styles.practiceButtonText}>
              Practice
            </Text>
          </TouchableOpacity>
        </View>

        {/* Quiz Modes */}
        <Text style={styles.sectionTitle}>Practice Modes</Text>

        <View style={styles.modeRow}>
          <TouchableOpacity style={styles.modeCard}>
            <View style={styles.modeIcon}>
              <Text>⚡</Text>
            </View>

            <Text style={styles.modeTitle}>Quick Quiz</Text>

            <Text style={styles.modeDescription}>
              5 questions
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.modeCard}>
            <View style={[styles.modeIcon, styles.purpleIcon]}>
              <Text>📋</Text>
            </View>

            <Text style={styles.modeTitle}>Custom Quiz</Text>

            <Text style={styles.modeDescription}>
              Choose topics
            </Text>
          </TouchableOpacity>
        </View>

        {/* Exam Mode */}
        <TouchableOpacity style={styles.examCard}>
          <View style={styles.examIcon}>
            <Text>🎓</Text>
          </View>

          <View style={styles.examInfo}>
            <Text style={styles.examTitle}>Exam Mode</Text>

            <Text style={styles.examDescription}>
              Simulate a real exam with timed questions.
            </Text>
          </View>

          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        {/* Recent Performance */}
        <Text style={styles.sectionTitle}>Recent Performance</Text>

        <View style={styles.performanceCard}>
          <View style={styles.scoreCircle}>
            <Text style={styles.scoreNumber}>78%</Text>
            <Text style={styles.scoreLabel}>Average</Text>
          </View>

          <View style={styles.performanceInfo}>
            <Text style={styles.performanceTitle}>
              Last 5 quizzes
            </Text>

            <Text style={styles.performanceText}>
              You are improving! Keep practicing your weak topics.
            </Text>

            <View style={styles.scoreRow}>
              <Text style={styles.score}>82%</Text>
              <Text style={styles.score}>75%</Text>
              <Text style={styles.score}>68%</Text>
              <Text style={styles.score}>84%</Text>
              <Text style={styles.score}>81%</Text>
            </View>
          </View>
        </View>

        <View style={{ height: 30 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F7FB",
  },

  content: {
    padding: 20,
    paddingTop: 55,
  },

  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },

  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#172554",
  },

  subtitle: {
    color: "#687181",
    fontSize: 13,
    marginTop: 4,
  },

  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    elevation: 2,
  },

  practiceBanner: {
    backgroundColor: "#172554",
    borderRadius: 20,
    padding: 20,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 25,
  },

  bannerText: {
    flex: 1,
  },

  bannerTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "800",
  },

  bannerSubtitle: {
    color: "#D8DDF5",
    fontSize: 11,
    marginTop: 6,
    marginBottom: 14,
  },

  bannerProgressBackground: {
    height: 7,
    backgroundColor: "#4A557D",
    borderRadius: 10,
    overflow: "hidden",
  },

  bannerProgressFill: {
    width: "40%",
    height: "100%",
    backgroundColor: "#6D4AFF",
    borderRadius: 10,
  },

  bannerProgressText: {
    color: "#D8DDF5",
    fontSize: 10,
    marginTop: 6,
  },

  targetIcon: {
    fontSize: 40,
    marginLeft: 10,
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },

  sectionTitle: {
    color: "#172554",
    fontSize: 17,
    fontWeight: "700",
    marginBottom: 10,
  },

  seeAll: {
    color: "#6D4AFF",
    fontSize: 12,
    fontWeight: "600",
  },

  topicCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    elevation: 2,
  },

  topicIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },

  redBackground: {
    backgroundColor: "#FFE9EE",
  },

  orangeBackground: {
    backgroundColor: "#FFF0DB",
  },

  topicInfo: {
    flex: 1,
    marginLeft: 12,
  },

  topicTitle: {
    color: "#172554",
    fontSize: 13,
    fontWeight: "700",
  },

  topicSubtitle: {
    color: "#687181",
    fontSize: 10,
    marginTop: 4,
    marginBottom: 7,
  },

  progressBackground: {
    height: 6,
    backgroundColor: "#E8EAF0",
    borderRadius: 10,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    borderRadius: 10,
  },

  practiceButton: {
    backgroundColor: "#6D4AFF",
    paddingHorizontal: 10,
    paddingVertical: 9,
    borderRadius: 11,
    marginLeft: 8,
  },

  practiceButtonText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "700",
  },

  modeRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 14,
  },

  modeCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    elevation: 2,
  },

  modeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#FFF3D8",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 10,
  },

  purpleIcon: {
    backgroundColor: "#F0EBFF",
  },

  modeTitle: {
    color: "#172554",
    fontWeight: "700",
    fontSize: 13,
  },

  modeDescription: {
    color: "#687181",
    fontSize: 10,
    marginTop: 4,
  },

  examCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 25,
    elevation: 2,
  },

  examIcon: {
    width: 46,
    height: 46,
    borderRadius: 13,
    backgroundColor: "#EAF2FF",
    justifyContent: "center",
    alignItems: "center",
  },

  examInfo: {
    flex: 1,
    marginLeft: 12,
  },

  examTitle: {
    color: "#172554",
    fontSize: 14,
    fontWeight: "700",
  },

  examDescription: {
    color: "#687181",
    fontSize: 10,
    marginTop: 4,
  },

  arrow: {
    fontSize: 28,
    color: "#8A91A1",
  },

  performanceCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    elevation: 2,
  },

  scoreCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#F0EBFF",
    justifyContent: "center",
    alignItems: "center",
  },

  scoreNumber: {
    color: "#6D4AFF",
    fontSize: 19,
    fontWeight: "800",
  },

  scoreLabel: {
    color: "#687181",
    fontSize: 9,
    marginTop: 2,
  },

  performanceInfo: {
    flex: 1,
    marginLeft: 15,
  },

  performanceTitle: {
    color: "#172554",
    fontSize: 13,
    fontWeight: "700",
  },

  performanceText: {
    color: "#687181",
    fontSize: 10,
    lineHeight: 15,
    marginTop: 4,
  },

  scoreRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },

  score: {
    color: "#19A974",
    fontSize: 9,
    fontWeight: "700",
  },
});
