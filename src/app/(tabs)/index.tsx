import { useRouter } from "expo-router";
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function HomeScreen() {
  const router = useRouter();

  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.smallText}>Good morning 👋</Text>
            <Text style={styles.title}>Ready to learn today?</Text>
          </View>

          <View style={styles.notification}>
            <Text style={styles.notificationText}>🔔</Text>
          </View>
        </View>

        {/* Streak Card */}
        <View style={styles.streakCard}>
          <View>
            <Text style={styles.streakTitle}>🔥 7 Day Streak</Text>
            <Text style={styles.streakSubtitle}>
              Keep learning every day!
            </Text>
          </View>

          <Text style={styles.streakNumber}>7</Text>
        </View>

        {/* Today's Goal */}
        <View style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={styles.cardTitle}>Today's Goal</Text>
            <Text style={styles.percentage}>70%</Text>
          </View>

          <Text style={styles.description}>
            20 min learning • 10 practice questions
          </Text>

          <View style={styles.progressBackground}>
            <View style={styles.progressFill} />
          </View>
        </View>

        {/* Continue Learning */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Continue Learning</Text>
          <Text style={styles.viewAll}>View All</Text>
        </View>

        <View style={styles.learningCard}>
          <View style={styles.subjectIcon}>
            <Text style={styles.pythonIcon}>🐍</Text>
          </View>

          <View style={styles.learningInfo}>
            <Text style={styles.learningTitle}>Python</Text>
            <Text style={styles.learningTopic}>Functions</Text>
            <Text style={styles.learningProgress}>32% completed</Text>
          </View>

          <TouchableOpacity style={styles.continueButton}>
            <Text style={styles.continueText}>Continue</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>

        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push("/(tabs)/topics")}
          >
            <Text style={styles.actionIcon}>📚</Text>
            <Text style={styles.actionText}>Learn</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push("/(tabs)/progress")}
          >
            <Text style={styles.actionIcon}>🎯</Text>
            <Text style={styles.actionText}>Practice</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.actionCard}
            onPress={() => router.push("/chat")}
          >
            <Text style={styles.actionIcon}>🤖</Text>
            <Text style={styles.actionText}>Ask Mentor</Text>
          </TouchableOpacity>
        </View>

        {/* Recommendation */}
        <Text style={styles.sectionTitle}>Recommended for you</Text>

        <View style={styles.recommendationCard}>
          <View style={styles.recommendationIcon}>
            <Text>💡</Text>
          </View>

          <View style={styles.recommendationInfo}>
            <Text style={styles.recommendationTitle}>Binary Trees</Text>
            <Text style={styles.recommendationText}>
              Next topic in Data Structures
            </Text>
          </View>

          <TouchableOpacity style={styles.startButton}>
            <Text style={styles.startText}>Start</Text>
          </TouchableOpacity>
        </View>

        <View style={{ height: 20 }} />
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
    marginBottom: 22,
  },

  smallText: {
    fontSize: 14,
    color: "#5B6472",
    marginBottom: 4,
  },

  title: {
    fontSize: 23,
    fontWeight: "700",
    color: "#172554",
  },

  notification: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    elevation: 2,
  },

  notificationText: {
    fontSize: 19,
  },

  streakCard: {
    backgroundColor: "#172554",
    borderRadius: 20,
    padding: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },

  streakTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "700",
  },

  streakSubtitle: {
    color: "#D8DDF5",
    fontSize: 12,
    marginTop: 5,
  },

  streakNumber: {
    color: "#FFFFFF",
    fontSize: 38,
    fontWeight: "800",
  },

  card: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 18,
    marginBottom: 24,
    elevation: 2,
  },

  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: "#172554",
  },

  percentage: {
    color: "#6D4AFF",
    fontWeight: "700",
  },

  description: {
    color: "#6B7280",
    fontSize: 12,
    marginTop: 7,
    marginBottom: 14,
  },

  progressBackground: {
    height: 8,
    backgroundColor: "#E9E7F7",
    borderRadius: 10,
    overflow: "hidden",
  },

  progressFill: {
    width: "70%",
    height: "100%",
    backgroundColor: "#6D4AFF",
    borderRadius: 10,
  },

  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },

  sectionTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#172554",
    marginBottom: 10,
  },

  viewAll: {
    fontSize: 12,
    color: "#6D4AFF",
    fontWeight: "600",
  },

  learningCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 24,
    elevation: 2,
  },

  subjectIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: "#FFF7E5",
    justifyContent: "center",
    alignItems: "center",
  },

  pythonIcon: {
    fontSize: 27,
  },

  learningInfo: {
    flex: 1,
    marginLeft: 12,
  },

  learningTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#172554",
  },

  learningTopic: {
    fontSize: 12,
    color: "#5B6472",
    marginTop: 3,
  },

  learningProgress: {
    fontSize: 11,
    color: "#6D4AFF",
    marginTop: 4,
  },

  continueButton: {
    backgroundColor: "#6D4AFF",
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
  },

  continueText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "700",
  },

  quickActions: {
    flexDirection: "row",
    gap: 10,
    marginBottom: 24,
  },

  actionCard: {
    flex: 1,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: "center",
    elevation: 2,
  },

  actionIcon: {
    fontSize: 23,
    marginBottom: 7,
  },

  actionText: {
    fontSize: 11,
    color: "#172554",
    fontWeight: "600",
  },

  recommendationCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    elevation: 2,
  },

  recommendationIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#FFF7D6",
    justifyContent: "center",
    alignItems: "center",
  },

  recommendationInfo: {
    flex: 1,
    marginLeft: 12,
  },

  recommendationTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: "#172554",
  },

  recommendationText: {
    fontSize: 11,
    color: "#6B7280",
    marginTop: 3,
  },

  startButton: {
    backgroundColor: "#F0ECFF",
    paddingHorizontal: 15,
    paddingVertical: 9,
    borderRadius: 12,
  },

  startText: {
    color: "#6D4AFF",
    fontWeight: "700",
    fontSize: 11,
  },
});