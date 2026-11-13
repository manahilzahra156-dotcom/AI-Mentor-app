import { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { getToken } from "../services/authStorage";

type Message = {
  id: string;
  text: string;
  sender: "user" | "ai";
};

// Your computer's local IP address
const BACKEND_URL = "http://192.168.100.24:3000";

const quickPrompts = [
  "Explain a topic",
  "Test my knowledge",
  "Help with homework",
  "Create a study plan",
];

export default function ChatScreen() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      text: "Hello! 👋 I'm your AI Mentor. What would you like to learn today?",
      sender: "ai",
    },
  ]);

  const sendMessage = async (customMessage?: string) => {
    const trimmedMessage = (customMessage ?? message).trim();

    if (!trimmedMessage || loading) {
      return;
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      text: trimmedMessage,
      sender: "user",
    };

    setMessages((previous) => [...previous, userMessage]);
    setMessage("");
    setLoading(true);

    try {
      // Get the JWT securely from the device
      const token = await getToken();

      if (!token) {
        throw new Error("Please log in again.");
      }

      const response = await fetch(`${BACKEND_URL}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: trimmedMessage,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
      }

      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: data.reply,
        sender: "ai",
      };

      setMessages((previous) => [...previous, aiMessage]);
    } catch (error) {
      console.error("Chat error:", error);

      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text:
          error instanceof Error
            ? error.message
            : "Sorry, I couldn't connect to the AI server.",
        sender: "ai",
      };

      setMessages((previous) => [...previous, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const renderMessage = ({ item }: { item: Message }) => {
    const isUser = item.sender === "user";

    return (
      <View
        style={[
          styles.messageRow,
          isUser ? styles.userRow : styles.aiRow,
        ]}
      >
        {!isUser && (
          <View style={styles.aiAvatar}>
            <Text style={styles.aiAvatarText}>AI</Text>
          </View>
        )}

        <View
          style={[
            styles.messageBubble,
            isUser ? styles.userBubble : styles.aiBubble,
          ]}
        >
          <Text
            style={[
              styles.messageText,
              isUser ? styles.userText : styles.aiText,
            ]}
          >
            {item.text}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerTitle}>AI Mentor</Text>
            <Text style={styles.headerSubtitle}>
              Your personal learning assistant
            </Text>
          </View>

          <View style={styles.statusBadge}>
            <View style={styles.statusDot} />
            <Text style={styles.statusText}>AI Online</Text>
          </View>
        </View>
      </View>

      {/* Chat */}
      <FlatList
        data={messages}
        renderItem={renderMessage}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.messagesContainer}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          messages.length === 1 ? (
            <View>
              <Text style={styles.quickTitle}>
                How can I help you?
              </Text>

              <View style={styles.quickGrid}>
                {quickPrompts.map((prompt) => (
                  <Pressable
                    key={prompt}
                    style={styles.quickCard}
                    onPress={() => setMessage(prompt)}
                  >
                    <Text style={styles.quickIcon}>
                      {prompt === "Explain a topic"
                        ? "📚"
                        : prompt === "Test my knowledge"
                        ? "🧠"
                        : prompt === "Help with homework"
                        ? "✏️"
                        : "📅"}
                    </Text>

                    <Text style={styles.quickText}>{prompt}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ) : null
        }
      />

      {/* Thinking indicator */}
      {loading && (
        <View style={styles.loadingContainer}>
          <View style={styles.loadingAvatar}>
            <Text style={styles.loadingAvatarText}>AI</Text>
          </View>

          <View style={styles.thinkingBox}>
            <ActivityIndicator size="small" />

            <Text style={styles.loadingText}>
              AI Mentor is thinking...
            </Text>
          </View>
        </View>
      )}

      {/* Input */}
      <View style={styles.inputArea}>
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={message}
            onChangeText={setMessage}
            placeholder="Ask your AI Mentor..."
            placeholderTextColor="#9CA3AF"
            multiline
          />

          <Pressable
            style={[
              styles.sendButton,
              (!message.trim() || loading) && styles.disabledButton,
            ]}
            onPress={() => sendMessage()}
            disabled={!message.trim() || loading}
          >
            <Text style={styles.sendButtonText}>
              {loading ? "..." : "➤"}
            </Text>
          </Pressable>
        </View>

        <Text style={styles.inputHint}>
          Ask questions, practice concepts, or create a study plan
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F6F7FB",
  },

  header: {
    paddingTop: 58,
    paddingBottom: 20,
    paddingHorizontal: 20,
    backgroundColor: "#172554",
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },

  headerTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },

  headerTitle: {
    fontSize: 26,
    fontWeight: "800",
    color: "#FFFFFF",
  },

  headerSubtitle: {
    marginTop: 5,
    fontSize: 14,
    color: "#CBD5E1",
  },

  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
  },

  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#22C55E",
    marginRight: 6,
  },

  statusText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#172554",
  },

  messagesContainer: {
    padding: 16,
    paddingBottom: 20,
  },

  quickTitle: {
    fontSize: 20,
    fontWeight: "800",
    color: "#172554",
    marginBottom: 12,
  },

  quickGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 20,
  },

  quickCard: {
    width: "48%",
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  quickIcon: {
    fontSize: 23,
    marginBottom: 8,
  },

  quickText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#374151",
  },

  messageRow: {
    flexDirection: "row",
    marginBottom: 14,
    alignItems: "flex-end",
  },

  aiRow: {
    justifyContent: "flex-start",
  },

  userRow: {
    justifyContent: "flex-end",
  },

  aiAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#6D4AFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },

  aiAvatarText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },

  messageBubble: {
    maxWidth: "78%",
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 18,
  },

  userBubble: {
    backgroundColor: "#6D4AFF",
    borderBottomRightRadius: 5,
  },

  aiBubble: {
    backgroundColor: "#FFFFFF",
    borderBottomLeftRadius: 5,
    borderWidth: 1,
    borderColor: "#E5E7EB",
  },

  messageText: {
    fontSize: 15,
    lineHeight: 22,
  },

  userText: {
    color: "#FFFFFF",
  },

  aiText: {
    color: "#1F2937",
  },

  loadingContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingBottom: 8,
  },

  loadingAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#6D4AFF",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 8,
  },

  loadingAvatarText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
  },

  thinkingBox: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FFFFFF",
    borderRadius: 15,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },

  loadingText: {
    marginLeft: 8,
    fontSize: 13,
    color: "#6B7280",
  },

  inputArea: {
    backgroundColor: "#FFFFFF",
    borderTopWidth: 1,
    borderTopColor: "#E5E7EB",
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 12,
  },

  inputContainer: {
    flexDirection: "row",
    alignItems: "flex-end",
  },

  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 110,
    backgroundColor: "#F3F4F6",
    borderRadius: 16,
    paddingHorizontal: 15,
    paddingVertical: 12,
    fontSize: 15,
    color: "#111827",
    marginRight: 8,
  },

  sendButton: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: "#6D4AFF",
    justifyContent: "center",
    alignItems: "center",
  },

  disabledButton: {
    opacity: 0.45,
  },

  sendButtonText: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
  },

  inputHint: {
    textAlign: "center",
    marginTop: 7,
    fontSize: 10,
    color: "#9CA3AF",
  },
});