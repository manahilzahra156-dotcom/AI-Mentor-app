import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function LearnScreen() {
  return (
    <View style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.content}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Learn</Text>
            <Text style={styles.subtitle}>
              Build your knowledge step by step
            </Text>
          </View>

          <View style={styles.searchIcon}>
            <Text>🔍</Text>
          </View>
        </View>

        {/* Search */}
        <View style={styles.searchBox}>
          <Text style={styles.searchEmoji}>🔍</Text>

          <TextInput
            placeholder="Search subjects or topics..."
            placeholderTextColor="#8A91A1"
            style={styles.searchInput}
          />
        </View>

        {/* Subjects */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Your Subjects</Text>
          <Text style={styles.viewAll}>View All</Text>
        </View>

        {/* Python */}
        <TouchableOpacity style={styles.subjectCard}>
          <View style={[styles.subjectIcon, { backgroundColor: "#FFF4DC" }]}>
            <Text style={styles.iconText}>🐍</Text>
          </View>

          <View style={styles.subjectInfo}>
            <Text style={styles.subjectName}>Python</Text>

            <Text style={styles.masteryText}>68% mastery</Text>

            <View style={styles.progressBackground}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: "68%",
                    backgroundColor: "#19A974",
                  },
                ]}
              />
            </View>
          </View>

          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        {/* Mobile Development */}
        <TouchableOpacity style={styles.subjectCard}>
          <View style={[styles.subjectIcon, { backgroundColor: "#EAF2FF" }]}>
            <Text style={styles.iconText}>📱</Text>
          </View>

          <View style={styles.subjectInfo}>
            <Text style={styles.subjectName}>Mobile Development</Text>

            <Text style={styles.masteryText}>42% mastery</Text>

            <View style={styles.progressBackground}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: "42%",
                    backgroundColor: "#3B82F6",
                  },
                ]}
              />
            </View>
          </View>

          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        {/* Artificial Intelligence */}
        <TouchableOpacity style={styles.subjectCard}>
          <View style={[styles.subjectIcon, { backgroundColor: "#F0E9FF" }]}>
            <Text style={styles.iconText}>🧠</Text>
          </View>

          <View style={styles.subjectInfo}>
            <Text style={styles.subjectName}>Artificial Intelligence</Text>

            <Text style={styles.masteryText}>31% mastery</Text>

            <View style={styles.progressBackground}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: "31%",
                    backgroundColor: "#7C4DFF",
                  },
                ]}
              />
            </View>
          </View>

          <Text style={styles.arrow}>›</Text>
        </TouchableOpacity>

        {/* Add Subject */}
        <TouchableOpacity style={styles.addSubject}>
          <Text style={styles.plus}>＋</Text>
          <Text style={styles.addText}>Add Subject</Text>
        </TouchableOpacity>

        {/* Popular Topics */}
        <Text style={styles.sectionTitle}>Popular Topics</Text>

        <View style={styles.topicCard}>
          {/* Variables */}
          <View style={styles.topicRow}>
            <View style={[styles.status, { backgroundColor: "#19A974" }]}>
              <Text style={styles.statusText}>✓</Text>
            </View>

            <Text style={styles.topicName}>Variables</Text>

            <Text style={styles.topicPercentageGreen}>90%</Text>
          </View>

          {/* Data Types */}
          <View style={styles.topicRow}>
            <View style={[styles.status, { backgroundColor: "#19A974" }]}>
              <Text style={styles.statusText}>✓</Text>
            </View>

            <Text style={styles.topicName}>Data Types</Text>

            <Text style={styles.topicPercentageGreen}>85%</Text>
          </View>

          {/* Conditions */}
          <View style={styles.topicRow}>
            <View style={[styles.status, { backgroundColor: "#19A974" }]}>
              <Text style={styles.statusText}>✓</Text>
            </View>

            <Text style={styles.topicName}>Conditions</Text>

            <Text style={styles.topicPercentageGreen}>78%</Text>
          </View>

          {/* Loops */}
          <View style={styles.topicRow}>
            <View style={[styles.status, { backgroundColor: "#F4B400" }]}>
              <Text style={styles.statusText}>!</Text>
            </View>

            <Text style={styles.topicName}>Loops</Text>

            <Text style={styles.topicPercentageYellow}>72%</Text>
          </View>

          {/* Functions */}
          <View style={styles.topicRow}>
            <View style={[styles.status, { backgroundColor: "#E85D75" }]}>
              <Text style={styles.statusText}>!</Text>
            </View>

            <Text style={styles.topicName}>Functions</Text>

            <Text style={styles.topicPercentageRed}>35%</Text>
          </View>

          {/* OOP */}
          <View style={[styles.topicRow, styles.lastRow]}>
            <View style={[styles.status, { backgroundColor: "#B7BDC9" }]}>
              <Text style={styles.statusText}>○</Text>
            </View>

            <Text style={styles.topicName}>Object-Oriented Programming</Text>

            <Text style={styles.topicPercentageGray}>12%</Text>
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
    fontSize: 13,
    color: "#687181",
    marginTop: 4,
  },

  searchIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    elevation: 2,
  },

  searchBox: {
    height: 52,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 15,
    marginBottom: 25,
    elevation: 2,
  },

  searchEmoji: {
    fontSize: 17,
    marginRight: 8,
  },

  searchInput: {
    flex: 1,
    fontSize: 13,
    color: "#172554",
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
    color: "#6D4AFF",
    fontSize: 12,
    fontWeight: "600",
  },

  subjectCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
    elevation: 2,
  },

  subjectIcon: {
    width: 50,
    height: 50,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },

  iconText: {
    fontSize: 25,
  },

  subjectInfo: {
    flex: 1,
    marginLeft: 13,
  },

  subjectName: {
    fontSize: 14,
    fontWeight: "700",
    color: "#172554",
    marginBottom: 5,
  },

  masteryText: {
    fontSize: 11,
    color: "#687181",
    marginBottom: 6,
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

  arrow: {
    fontSize: 27,
    color: "#8A91A1",
    marginLeft: 8,
  },

  addSubject: {
    height: 48,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: "#DDD8FF",
    backgroundColor: "#F7F5FF",
    justifyContent: "center",
    alignItems: "center",
    flexDirection: "row",
    marginBottom: 28,
  },

  plus: {
    fontSize: 20,
    color: "#6D4AFF",
    marginRight: 5,
  },

  addText: {
    color: "#6D4AFF",
    fontWeight: "700",
    fontSize: 13,
  },

  topicCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 18,
    paddingHorizontal: 15,
    elevation: 2,
  },

  topicRow: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F1F5",
  },

  lastRow: {
    borderBottomWidth: 0,
  },

  status: {
    width: 22,
    height: 22,
    borderRadius: 11,
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },

  statusText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },

  topicName: {
    flex: 1,
    fontSize: 13,
    color: "#26334D",
  },

  topicPercentageGreen: {
    color: "#19A974",
    fontWeight: "700",
    fontSize: 12,
  },

  topicPercentageYellow: {
    color: "#D89B00",
    fontWeight: "700",
    fontSize: 12,
  },

  topicPercentageRed: {
    color: "#E85D75",
    fontWeight: "700",
    fontSize: 12,
  },

  topicPercentageGray: {
    color: "#8A91A1",
    fontWeight: "700",
    fontSize: 12,
  },
});