import {
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

export default function ProgressScreen() {
  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Your Progress</Text>
        <Text style={styles.subtitle}>
          Keep learning and build your skills
        </Text>
      </View>

      {/* Overall Mastery */}
      <View style={styles.masteryCard}>
        <View>
          <Text style={styles.cardLabel}>Overall Mastery</Text>
          <Text style={styles.masteryNumber}>64%</Text>
          <Text style={styles.masteryText}>
            You're making great progress!
          </Text>
        </View>

        <View style={styles.progressCircle}>
          <Text style={styles.circleText}>64%</Text>
        </View>
      </View>

      {/* Statistics */}
      <Text style={styles.sectionTitle}>Your Statistics</Text>

      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statIcon}>🔥</Text>
          <Text style={styles.statNumber}>7</Text>
          <Text style={styles.statLabel}>Day Streak</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statIcon}>⏱️</Text>
          <Text style={styles.statNumber}>12h</Text>
          <Text style={styles.statLabel}>Study Time</Text>
        </View>

        <View style={styles.statCard}>
          <Text style={styles.statIcon}>✓</Text>
          <Text style={styles.statNumber}>86</Text>
          <Text style={styles.statLabel}>Questions</Text>
        </View>
      </View>

      {/* Subject Progress */}
      <Text style={styles.sectionTitle}>Subject Progress</Text>

      <View style={styles.subjectCard}>
        <View style={styles.subjectHeader}>
          <Text style={styles.subjectName}>Python</Text>
          <Text style={styles.subjectPercentage}>68%</Text>
        </View>

        <View style={styles.progressBackground}>
          <View
            style={[
              styles.progressFill,
              { width: "68%" },
            ]}
          />
        </View>

        <Text style={styles.subjectInfo}>
          12 topics completed
        </Text>
      </View>

      <View style={styles.subjectCard}>
        <View style={styles.subjectHeader}>
          <Text style={styles.subjectName}>Mobile Development</Text>
          <Text style={styles.subjectPercentage}>42%</Text>
        </View>

        <View style={styles.progressBackground}>
          <View
            style={[
              styles.progressFill,
              styles.mobileProgress,
              { width: "42%" },
            ]}
          />
        </View>

        <Text style={styles.subjectInfo}>
          7 topics completed
        </Text>
      </View>

      <View style={styles.subjectCard}>
        <View style={styles.subjectHeader}>
          <Text style={styles.subjectName}>Artificial Intelligence</Text>
          <Text style={styles.subjectPercentage}>31%</Text>
        </View>

        <View style={styles.progressBackground}>
          <View
            style={[
              styles.progressFill,
              styles.aiProgress,
              { width: "31%" },
            ]}
          />
        </View>

        <Text style={styles.subjectInfo}>
          5 topics completed
        </Text>
      </View>

      {/* Strong Topics */}
      <Text style={styles.sectionTitle}>Strong Topics 💪</Text>

      <View style={styles.topicCard}>
        <Text style={styles.topicName}>Variables</Text>
        <Text style={styles.topicScore}>90%</Text>
      </View>

      <View style={styles.topicCard}>
        <Text style={styles.topicName}>Data Types</Text>
        <Text style={styles.topicScore}>85%</Text>
      </View>

      <View style={styles.topicCard}>
        <Text style={styles.topicName}>Conditions</Text>
        <Text style={styles.topicScore}>78%</Text>
      </View>

      {/* Weak Topics */}
      <Text style={styles.sectionTitle}>Topics to Improve 🎯</Text>

      <View style={styles.weakCard}>
        <View>
          <Text style={styles.weakTopic}>Python Functions</Text>
          <Text style={styles.weakInfo}>
            Practice recommended
          </Text>
        </View>

        <Text style={styles.weakScore}>35%</Text>
      </View>

      <View style={styles.weakCard}>
        <View>
          <Text style={styles.weakTopic}>Binary Trees</Text>
          <Text style={styles.weakInfo}>
            Practice recommended
          </Text>
        </View>

        <Text style={styles.weakScore}>32%</Text>
      </View>

      {/* AI Recommendation */}
      <View style={styles.recommendationCard}>
        <Text style={styles.recommendationTitle}>
          🤖 AI Recommendation
        </Text>

        <Text style={styles.recommendationText}>
          Focus on Python Functions next. Complete a short
          lesson and take a practice quiz to improve your
          mastery.
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F7FB",
  },

  content: {
    padding: 20,
    paddingBottom: 35,
  },

  header: {
    marginTop: 45,
    marginBottom: 22,
  },

  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#172554",
  },

  subtitle: {
    marginTop: 6,
    fontSize: 14,
    color: "#6B7280",
  },

  masteryCard: {
    backgroundColor: "#172554",
    borderRadius: 22,
    padding: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  cardLabel: {
    color: "#CBD5E1",
    fontSize: 14,
    fontWeight: "600",
  },

  masteryNumber: {
    color: "#FFFFFF",
    fontSize: 38,
    fontWeight: "800",
    marginTop: 5,
  },

  masteryText: {
    color: "#CBD5E1",
    fontSize: 12,
    marginTop: 2,
  },

  progressCircle: {
    width: 82,
    height: 82,
    borderRadius: 41,
    borderWidth: 8,
    borderColor: "#8B5CF6",
    justifyContent: "center",
    alignItems: "center",
  },

  circleText: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: "800",
    color: "#172554",
    marginTop: 25,
    marginBottom: 12,
  },

  statsRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },

  statCard: {
    width: "31.5%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  statIcon: {
    fontSize: 22,
    marginBottom: 5,
  },

  statNumber: {
    fontSize: 19,
    fontWeight: "800",
    color: "#172554",
  },

  statLabel: {
    fontSize: 10,
    color: "#6B7280",
    marginTop: 3,
    textAlign: "center",
  },

  subjectCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 17,
    padding: 16,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  subjectHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 10,
  },

  subjectName: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1F2937",
    flex: 1,
  },

  subjectPercentage: {
    fontSize: 14,
    fontWeight: "800",
    color: "#6D4AFF",
  },

  progressBackground: {
    height: 8,
    backgroundColor: "#E5E7EB",
    borderRadius: 10,
    overflow: "hidden",
  },

  progressFill: {
    height: "100%",
    backgroundColor: "#6D4AFF",
    borderRadius: 10,
  },

  mobileProgress: {
    backgroundColor: "#14B8A6",
  },

  aiProgress: {
    backgroundColor: "#F59E0B",
  },

  subjectInfo: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 8,
  },

  topicCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 15,
    marginBottom: 9,
    flexDirection: "row",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  topicName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#374151",
  },

  topicScore: {
    fontSize: 14,
    fontWeight: "800",
    color: "#16A34A",
  },

  weakCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    padding: 15,
    marginBottom: 9,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#FECACA",
  },

  weakTopic: {
    fontSize: 14,
    fontWeight: "700",
    color: "#374151",
  },

  weakInfo: {
    fontSize: 11,
    color: "#9CA3AF",
    marginTop: 4,
  },

  weakScore: {
    fontSize: 16,
    fontWeight: "800",
    color: "#DC2626",
  },

  recommendationCard: {
    backgroundColor: "#EEF2FF",
    borderRadius: 18,
    padding: 17,
    marginTop: 16,
    borderWidth: 1,
    borderColor: "#DDD6FE",
  },

  recommendationTitle: {
    fontSize: 15,
    fontWeight: "800",
    color: "#4338CA",
    marginBottom: 7,
  },

  recommendationText: {
    fontSize: 13,
    lineHeight: 20,
    color: "#4B5563",
  },
});