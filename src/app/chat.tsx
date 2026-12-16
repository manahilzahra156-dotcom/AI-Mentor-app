
import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import ChatLessonActions from "../components/ChatLessonActions";

import {
  AudioModule,
  RecordingPresets,
  setAudioModeAsync,
  useAudioRecorder,
} from "expo-audio";

import { Ionicons } from "@expo/vector-icons";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as FileSystem from "expo-file-system/legacy";
import * as Speech from "expo-speech";

import { getSupabaseSession } from "../services/supabaseAuth";
import { useAppTheme } from "../services/ThemeContext";

import {
  addCloudChatMessage,
  createChatConversation,
  deleteChatConversation,
  listChatConversations,
  listChatMessages,
  renameChatConversation,
  type ChatConversation,
} from "../services/chatHistoryService";

type Message = {
  id: string;
  text: string;
  sender: "user" | "ai";
  imageUri?: string | null;
  kind?: "voice";
};

type MediaData = {
  imageBase64?: string;
  imageMimeType?: string;
  imageUri?: string | null;
};

const BACKEND_URL = "https://aimentor-backend-production.up.railway.app";

const WELCOME_MESSAGE: Message = {
  id: "welcome",
  text: "Hello! 👋 I'm your AI Mentor. What would you like to learn today?",
  sender: "ai",
};

const quickPrompts = [
  { title: "Explain a topic", icon: "📚" },
  { title: "Test my knowledge", icon: "🧠" },
  { title: "Help with homework", icon: "✏️" },
  { title: "Create a study plan", icon: "📅" },
];

export default function ChatScreen() {
  const { theme } = useAppTheme();
  const colors = theme.colors;
  const styles = createStyles(colors);

  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [recording, setRecording] = useState(false);

  const [cameraVisible, setCameraVisible] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);

  const [speakingMessageId, setSpeakingMessageId] =
    useState<string | null>(null);

  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConversationId, setActiveConversationId] =
    useState<string | null>(null);

  const [historyVisible, setHistoryVisible] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [renameVisible, setRenameVisible] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [conversationToRename, setConversationToRename] =
    useState<string | null>(null);

  const speechRequestId = useRef(0);
  const cameraRef = useRef<CameraView>(null);
  const listRef = useRef<FlatList<Message>>(null);

  const [cameraPermission, requestCameraPermission] =
    useCameraPermissions();

  const audioRecorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);

  // Convert SQLite history into chat messages.
  const convertSavedMessages = (
    savedMessages: Awaited<ReturnType<typeof listChatMessages>>
  ): Message[] => {
    if (savedMessages.length === 0) {
      return [WELCOME_MESSAGE];
    }

    return savedMessages.map((item) => ({
      id: item.id,
      text: item.content,
      sender: item.role === "user" ? "user" : "ai",
      imageUri: item.image_uri ?? null,
    }));
  };

  // Load locally saved history.
  useEffect(() => {
    let mounted = true;

    const loadInitialHistory = async () => {
      try {
        setHistoryLoading(true);

        const savedConversations = await listChatConversations();

        if (!mounted) return;

        setConversations(savedConversations);

        if (savedConversations.length > 0) {
          const latest = savedConversations[0];
          const savedMessages = await listChatMessages(latest.id);

          if (!mounted) return;

          setActiveConversationId(latest.id);
          setMessages(convertSavedMessages(savedMessages));
        } else {
          const created = await createChatConversation("New Chat");

          if (!mounted) return;

          setConversations([created]);
          setActiveConversationId(created.id);
          setMessages([WELCOME_MESSAGE]);
        }
      } catch (error) {
        console.error("Chat history loading error:", error);

        if (mounted) {
          setMessages([WELCOME_MESSAGE]);

          Alert.alert(
            "Chat history",
            error instanceof Error
              ? error.message
              : "Unable to load chat history."
          );
        }
      } finally {
        if (mounted) setHistoryLoading(false);
      }
    };

    loadInitialHistory();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      requestAnimationFrame(() =>
        listRef.current?.scrollToEnd({ animated: true })
      );
    }
  }, [messages, loading]);

  const refreshConversations = async () => {
    const updated = await listChatConversations();
    setConversations(updated);
  };

  const stopSpeaking = () => {
    speechRequestId.current += 1;
    Speech.stop();
    setSpeakingMessageId(null);
  };

  // Create a new conversation.
  const startNewChat = async () => {
    if (loading || historyLoading) return;

    try {
      setHistoryLoading(true);

      const created = await createChatConversation("New Chat");

      setConversations((previous) => [
        created,
        ...previous.filter((item) => item.id !== created.id),
      ]);

      setActiveConversationId(created.id);
      setMessages([WELCOME_MESSAGE]);
      setMessage("");
      setHistoryVisible(false);
      stopSpeaking();
    } catch (error) {
      Alert.alert(
        "New chat error",
        error instanceof Error ? error.message : "Unable to create chat."
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  // Open an existing conversation.
  const openConversation = async (conversation: ChatConversation) => {
    if (loading || historyLoading) return;

    try {
      setHistoryLoading(true);

      const savedMessages = await listChatMessages(conversation.id);

      setActiveConversationId(conversation.id);
      setMessages(convertSavedMessages(savedMessages));
      setMessage("");
      setHistoryVisible(false);
      stopSpeaking();
    } catch (error) {
      Alert.alert(
        "Unable to open chat",
        error instanceof Error ? error.message : "Please try again."
      );
    } finally {
      setHistoryLoading(false);
    }
  };

  // Rename conversation.
  const openRenameDialog = (conversation: ChatConversation) => {
    setConversationToRename(conversation.id);
    setRenameValue(conversation.title);
    setRenameVisible(true);
  };

  const saveConversationRename = async () => {
    const title = renameValue.trim();

    if (!title || !conversationToRename) {
      Alert.alert("Invalid title", "Please enter a chat title.");
      return;
    }

    try {
      await renameChatConversation(conversationToRename, title);

      setConversations((previous) =>
        previous.map((item) =>
          item.id === conversationToRename
            ? { ...item, title }
            : item
        )
      );

      setRenameVisible(false);
      setConversationToRename(null);
      setRenameValue("");
    } catch (error) {
      Alert.alert(
        "Rename error",
        error instanceof Error ? error.message : "Unable to rename chat."
      );
    }
  };

  // Delete conversation.
  const performDeleteConversation = async (conversationId: string) => {
    try {
      await deleteChatConversation(conversationId);

      const remaining = await listChatConversations();
      setConversations(remaining);

      if (activeConversationId === conversationId) {
        if (remaining.length > 0) {
          const next = remaining[0];
          const savedMessages = await listChatMessages(next.id);

          setActiveConversationId(next.id);
          setMessages(convertSavedMessages(savedMessages));
        } else {
          const created = await createChatConversation("New Chat");

          setConversations([created]);
          setActiveConversationId(created.id);
          setMessages([WELCOME_MESSAGE]);
        }
      }

      setHistoryVisible(false);
    } catch (error) {
      Alert.alert(
        "Delete error",
        error instanceof Error ? error.message : "Unable to delete chat."
      );
    }
  };

  const confirmDeleteConversation = (conversation: ChatConversation) => {
    Alert.alert(
      "Delete conversation",
      `Are you sure you want to delete "${conversation.title}"? This cannot be undone.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => performDeleteConversation(conversation.id),
        },
      ]
    );
  };

  // Ensure a conversation exists before sending.
  const ensureActiveConversation = async (): Promise<string> => {
    if (activeConversationId) return activeConversationId;

    const created = await createChatConversation("New Chat");

    setActiveConversationId(created.id);
    setConversations((previous) => [created, ...previous]);

    return created.id;
  };

  // Send a text or image message.
  const sendMessage = async (
    customMessage?: string,
    media?: MediaData,
    kind?: "voice"
  ) => {
    const trimmedMessage = (customMessage ?? message).trim();
    const imageUri = media?.imageUri ?? null;

    if (!trimmedMessage && !media?.imageBase64) return;
    if (loading) return;
    // Prepare previous conversation messages for Gemini.
// Exclude the welcome message and temporary error messages.
const conversationHistory = messages
  .filter(
    (item) =>
      item.id !== "welcome" &&
      !item.id.startsWith("error-")
  )
  .slice(-12)
  .map((item) => ({
    role: item.sender === "ai" ? "assistant" : "user",
    content: item.text.slice(0, 4000),
  }));

// Find the most recent image shared in this conversation.
const previousImageMessage = [...messages]
  .reverse()
  .find(
    (item) =>
      item.sender === "user" &&
      typeof item.imageUri === "string" &&
      item.imageUri.length > 0
  );

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      text: trimmedMessage || "Please analyze this picture.",
      sender: "user",
      imageUri,
      kind,
    };

    setMessages((previous) => [...previous, userMessage]);
    setMessage("");
    setLoading(true);

    try {
      const conversationId = await ensureActiveConversation();

      // Save user message locally first.
      await addCloudChatMessage(
        conversationId,
        "user",
        userMessage.text,
        imageUri
      );

      // Automatically name the conversation.
      const current = conversations.find(
        (item) => item.id === conversationId
      );

      if (!current || current.title === "New Chat") {
        const title =
          userMessage.text.length > 45
            ? `${userMessage.text.slice(0, 45).trim()}...`
            : userMessage.text;

        if (title) {
          await renameChatConversation(conversationId, title);

          setConversations((previous) =>
            previous.map((item) =>
              item.id === conversationId
                ? { ...item, title }
                : item
            )
          );
        }
      }

      // AI generation requires an authenticated online session.
      const session = await getSupabaseSession();

      if (!session?.access_token) {
        throw new Error(
          "Your message has been saved on this device. Connect to the internet and log in again to receive an AI response."
        );
      }

      // Restore the previous image if this conversation contains one.
// The image is stored locally, so it can be loaded again from its URI.
let contextImageBase64: string | undefined;

if (!media?.imageBase64 && previousImageMessage?.imageUri) {
  try {
    const savedImage = await FileSystem.readAsStringAsync(
      previousImageMessage.imageUri,
      {
        encoding: FileSystem.EncodingType.Base64,
      }
    );

    // Only attach images within the backend's size limit.
    if (savedImage && savedImage.length <= 8_000_000) {
      contextImageBase64 = savedImage;
    }
  } catch (imageError) {
    console.warn(
      "Previous conversation image could not be restored:",
      imageError
    );
  }
}

const response = await fetch(`${BACKEND_URL}/chat`, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Authorization: `Bearer ${session.access_token}`,
  },
  body: JSON.stringify({
    message: `${userMessage.text}

Please format your answer clearly using Markdown when appropriate. Use descriptive headings, short paragraphs, bullet points or numbered steps, bold key terms, and fenced code blocks for programming examples. Keep simple answers concise.`,
    history: conversationHistory,
    imageBase64: media?.imageBase64,
    imageMimeType: media?.imageMimeType,
    contextImageBase64,
    contextImageMimeType: contextImageBase64 ? "image/jpeg" : undefined,
  }),
});
      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Something went wrong while contacting AI Mentor."
        );
      }

      if (typeof data.reply !== "string" || !data.reply.trim()) {
        throw new Error("AI returned an invalid response.");
      }

      const aiMessage: Message = {
        id: `ai-${Date.now()}`,
        text: data.reply,
        sender: "ai",
      };

      setMessages((previous) => [...previous, aiMessage]);

      // Save AI response locally first.
      await addCloudChatMessage(
        conversationId,
        "assistant",
        aiMessage.text
      );

      await refreshConversations();
    } catch (error) {
      console.error("Chat error:", error);

      const errorText =
        error instanceof Error
          ? error.message
          : "Sorry, I couldn't connect to the AI server.";

      // Error is displayed but is not saved as an AI message.
      setMessages((previous) => [
        ...previous,
        {
          id: `error-${Date.now()}`,
          text: errorText,
          sender: "ai",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  // Camera permission and opening.
  const openCamera = async () => {
    try {
      if (!cameraPermission?.granted) {
        const permission = await requestCameraPermission();

        if (!permission.granted) {
          Alert.alert(
            "Camera permission",
            "Please allow camera access to use image recognition."
          );
          return;
        }
      }

      setCameraReady(false);
      setCameraVisible(true);
    } catch {
      Alert.alert("Camera error", "Unable to open the camera.");
    }
  };

  // Capture and send photo.
  const capturePhoto = async () => {
    if (!cameraRef.current || !cameraReady || loading) return;

    try {
      const photo = await cameraRef.current.takePictureAsync({
        quality: 0.65,
        base64: true,
      });

      if (!photo?.base64 || !photo.uri) {
        throw new Error("Unable to capture the image.");
      }

      let savedImageUri = photo.uri;

      if (FileSystem.documentDirectory) {
        const destination =
          `${FileSystem.documentDirectory}chat-photo-${Date.now()}.jpg`;

        await FileSystem.copyAsync({
          from: photo.uri,
          to: destination,
        });

        savedImageUri = destination;
      }

      setCameraVisible(false);

      await sendMessage(
        message.trim() || "Please explain what is in this picture.",
        {
          imageBase64: photo.base64,
          imageMimeType: "image/jpeg",
          imageUri: savedImageUri,
        }
      );
    } catch (error) {
      Alert.alert(
        "Photo error",
        error instanceof Error ? error.message : "Unable to capture photo."
      );
    }
  };

  // Start voice recording.
  const startRecording = async () => {
    if (loading) return;

    try {
      const permission =
        await AudioModule.requestRecordingPermissionsAsync();

      if (!permission.granted) {
        Alert.alert(
          "Microphone permission",
          "Please allow microphone access to ask questions by voice."
        );
        return;
      }

      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: true,
      });

      await audioRecorder.prepareToRecordAsync();
      audioRecorder.record();

      setRecording(true);
    } catch (error) {
      console.error("Recording start error:", error);

      Alert.alert(
        "Recording error",
        "Unable to start microphone recording."
      );
    }
  };

  // Stop recording, transcribe, and send the transcript.
  const stopRecording = async () => {
    try {
      await audioRecorder.stop();
      setRecording(false);

      await setAudioModeAsync({
        playsInSilentMode: true,
        allowsRecording: false,
      });

      const recordingUri = audioRecorder.uri;

      if (!recordingUri) {
        throw new Error("Recording file was not created.");
      }

      const audioBase64 = await FileSystem.readAsStringAsync(
        recordingUri,
        {
          encoding: FileSystem.EncodingType.Base64,
        }
      );

      if (!audioBase64) {
        throw new Error("The recording is empty.");
      }

      const session = await getSupabaseSession();

      if (!session?.access_token) {
        throw new Error("Please log in again.");
      }

      setLoading(true);

      const response = await fetch(`${BACKEND_URL}/transcribe`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({
          audioBase64,
          audioMimeType: "audio/mp4",
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to transcribe audio.");
      }

      if (
        typeof data.transcript !== "string" ||
        !data.transcript.trim()
      ) {
        throw new Error(
          "No speech could be recognized. Please try again."
        );
      }

      const transcript = data.transcript.trim();

      setLoading(false);
      setMessage(transcript);

      await sendMessage(transcript, undefined, "voice");
    } catch (error) {
      setRecording(false);
      setLoading(false);

      console.error("Recording upload error:", error);

      Alert.alert(
        "Voice error",
        error instanceof Error
          ? error.message
          : "Unable to process your voice recording."
      );
    }
  };

  const toggleRecording = async () => {
    if (recording) {
      await stopRecording();
    } else {
      await startRecording();
    }
  };

  // AI speech playback.
  const speakMessage = (item: Message) => {
    speechRequestId.current += 1;
    const requestId = speechRequestId.current;

    Speech.stop();
    setSpeakingMessageId(item.id);

    Speech.speak(item.text, {
      language: "en-US",
      rate: 0.95,
      pitch: 1.0,
      onDone: () => {
        if (speechRequestId.current === requestId) {
          setSpeakingMessageId(null);
        }
      },
      onStopped: () => {
        if (speechRequestId.current === requestId) {
          setSpeakingMessageId(null);
        }
      },
      onError: (error) => {
        console.error("Speech playback error:", error);

        if (speechRequestId.current === requestId) {
          setSpeakingMessageId(null);
        }
      },
    });
  };

  useEffect(() => {
    return () => {
      speechRequestId.current += 1;
      Speech.stop();
    };
  }, []);

  // Render an individual message.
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
          {item.kind === "voice" && (
            <View style={styles.voiceTranscriptLabel}>
              <Ionicons
                name="mic"
                size={13}
                color={isUser ? "#FFFFFF" : colors.primary}
              />
              <Text
                style={[
                  styles.voiceTranscriptText,
                  isUser && { color: "#FFFFFF" },
                ]}
              >
                Voice transcript
              </Text>
            </View>
          )}

          {item.imageUri ? (
            <Image
              source={{ uri: item.imageUri }}
              style={styles.messageImage}
              resizeMode="cover"
            />
          ) : null}

          {isUser ? (
            <Text style={[styles.messageText, styles.userText]}>
              {item.text}
            </Text>
          ) : (
            <View style={styles.aiFormattedContent}>
              {renderAIContent(item.text, styles)}
            </View>
          )}

          {!isUser && !item.id.startsWith("error-") && (
            <Pressable
              style={styles.speakButton}
              onPress={() =>
                speakingMessageId === item.id
                  ? stopSpeaking()
                  : speakMessage(item)
              }
            >
              <Text style={styles.speakText}>
                {speakingMessageId === item.id
                  ? "■ Stop"
                  : "🔊 Listen"}
              </Text>
            </Pressable>
          )}

          {!isUser &&
            item.id !== "welcome" &&
            !item.id.startsWith("error-") && (
              <ChatLessonActions content={item.text} />
            )}
        </View>
      </View>
    );
  };

  const activeTitle =
    conversations.find((item) => item.id === activeConversationId)?.title ??
    "New Chat";

  return (
    <>
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={styles.headerTitleContainer}>
              <View style={styles.headerLogo}>
                <Text style={styles.headerLogoText}>AI</Text>
              </View>

              <View>
                <Text style={styles.headerTitle}>AI Mentor</Text>
                <Text style={styles.headerSubtitle}>
                  Your personal learning assistant
                </Text>
              </View>
            </View>

            <View style={styles.headerActions}>
              <Pressable
                style={styles.headerActionButton}
                onPress={() => setHistoryVisible(true)}
                accessibilityLabel="Chat history"
              >
                <Ionicons name="time-outline" size={22} color="#FFFFFF" />
              </Pressable>

              <Pressable
                style={styles.headerActionButton}
                onPress={startNewChat}
                disabled={loading || historyLoading}
                accessibilityLabel="Start a new chat"
              >
                <Ionicons name="add" size={25} color="#FFFFFF" />
              </Pressable>
            </View>
          </View>

          <View style={styles.headerBottom}>
            <Text style={styles.headerBottomTitle} numberOfLines={1}>
              {activeTitle}
            </Text>

            <View style={styles.statusBadge}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>Local history</Text>
            </View>
          </View>
        </View>

        {/* Messages */}
        <FlatList
          ref={listRef}
          data={messages}
          renderItem={renderMessage}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.messagesContainer}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            messages.length === 1 ? (
              <View>
                <Text style={styles.quickTitle}>
                  How can I help you?
                </Text>

                <Text style={styles.quickSubtitle}>
                  Choose a suggestion or ask me anything.
                </Text>

                <View style={styles.quickGrid}>
                  {quickPrompts.map((prompt) => (
                    <Pressable
                      key={prompt.title}
                      style={({ pressed }) => [
                        styles.quickCard,
                        pressed && styles.pressedCard,
                      ]}
                      onPress={() => setMessage(prompt.title)}
                    >
                      <Text style={styles.quickIcon}>
                        {prompt.icon}
                      </Text>
                      <Text style={styles.quickText}>
                        {prompt.title}
                      </Text>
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
              <ActivityIndicator size="small" color={colors.primary} />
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
              placeholderTextColor={colors.textMuted}
              multiline
              editable={!loading}
            />

            <Pressable
              style={styles.toolButton}
              onPress={openCamera}
              disabled={loading || recording}
            >
              <Ionicons
                name="camera-outline"
                size={25}
                color={colors.primary}
              />
            </Pressable>

            <Pressable
              style={[
                styles.toolButton,
                recording && styles.recordingButton,
              ]}
              onPress={toggleRecording}
              disabled={loading}
            >
              <Ionicons
                name={recording ? "stop-circle" : "pulse"}
                size={25}
                color={recording ? "#DC2626" : colors.primary}
              />
            </Pressable>

            <Pressable
              style={[
                styles.sendButton,
                (!message.trim() || loading || recording) &&
                  styles.disabledButton,
              ]}
              onPress={() => sendMessage()}
              disabled={!message.trim() || loading || recording}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Ionicons name="send" size={20} color="#FFFFFF" />
              )}
            </Pressable>
          </View>

          <Text style={styles.inputHint}>
            📷 Image questions • 🎤 Voice questions • 🔊 AI voice replies
          </Text>

          {recording && (
            <Text style={styles.recordingHint}>
              Recording... Tap the microphone button again to send.
            </Text>
          )}
        </View>
      </KeyboardAvoidingView>

      {/* History modal */}
      <Modal
        visible={historyVisible}
        animationType="slide"
        transparent
        onRequestClose={() => setHistoryVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.historyPanel}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Chat history</Text>
                <Text style={styles.modalSubtitle}>
                  Saved on this device and synced when online.
                </Text>
              </View>

              <Pressable
                style={styles.modalCloseButton}
                onPress={() => setHistoryVisible(false)}
              >
                <Ionicons name="close" size={23} color={colors.text} />
              </Pressable>
            </View>

            <Pressable
              style={styles.newChatButton}
              onPress={startNewChat}
              disabled={historyLoading || loading}
            >
              <Ionicons
                name="add-circle-outline"
                size={21}
                color="#FFFFFF"
              />
              <Text style={styles.newChatButtonText}>New Chat</Text>
            </Pressable>

            <Text style={styles.historySectionTitle}>
              Recent conversations
            </Text>

            {historyLoading ? (
              <View style={styles.historyLoading}>
                <ActivityIndicator color={colors.primary} />
                <Text style={styles.historyEmptyText}>
                  Loading conversations...
                </Text>
              </View>
            ) : (
              <FlatList
                data={conversations}
                keyExtractor={(item) => item.id}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.historyList}
                ListEmptyComponent={
                  <Text style={styles.historyEmptyText}>
                    No conversations yet.
                  </Text>
                }
                renderItem={({ item }) => (
                  <Pressable
                    style={[
                      styles.historyItem,
                      item.id === activeConversationId &&
                        styles.historyItemActive,
                    ]}
                    onPress={() => openConversation(item)}
                    disabled={loading}
                  >
                    <View style={styles.historyItemIcon}>
                      <Ionicons
                        name="chatbubble-outline"
                        size={19}
                        color={colors.primary}
                      />
                    </View>

                    <View style={styles.historyItemContent}>
                      <Text
                        style={styles.historyItemTitle}
                        numberOfLines={1}
                      >
                        {item.title}
                      </Text>

                      <Text style={styles.historyItemDate}>
                        {new Date(item.updated_at).toLocaleDateString()}
                      </Text>
                    </View>

                    <Pressable
                      style={styles.historyAction}
                      onPress={() => openRenameDialog(item)}
                      accessibilityLabel="Rename conversation"
                    >
                      <Ionicons
                        name="pencil-outline"
                        size={18}
                        color={colors.textSecondary}
                      />
                    </Pressable>

                    <Pressable
                      style={styles.historyAction}
                      onPress={() => confirmDeleteConversation(item)}
                      accessibilityLabel="Delete conversation"
                    >
                      <Ionicons
                        name="trash-outline"
                        size={18}
                        color="#DC2626"
                      />
                    </Pressable>
                  </Pressable>
                )}
              />
            )}
          </View>
        </View>
      </Modal>

      {/* Rename modal */}
      <Modal
        visible={renameVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setRenameVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.renamePanel}>
            <Text style={styles.modalTitle}>Rename chat</Text>
            <Text style={styles.modalSubtitle}>
              Give this conversation a name.
            </Text>

            <TextInput
              style={styles.renameInput}
              value={renameValue}
              onChangeText={setRenameValue}
              placeholder="Enter chat name"
              placeholderTextColor={colors.textMuted}
              autoFocus
              maxLength={80}
            />

            <View style={styles.renameActions}>
              <Pressable
                style={styles.cancelButton}
                onPress={() => setRenameVisible(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </Pressable>

              <Pressable
                style={styles.saveRenameButton}
                onPress={saveConversationRename}
              >
                <Text style={styles.saveRenameText}>Save</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Camera modal */}
      <Modal
        visible={cameraVisible}
        animationType="slide"
        onRequestClose={() => setCameraVisible(false)}
      >
        <View style={styles.cameraContainer}>
          <CameraView
            ref={cameraRef}
            style={styles.camera}
            facing="back"
            onCameraReady={() => setCameraReady(true)}
          />

          <View style={styles.cameraHeader}>
            <Text style={styles.cameraTitle}>
              Ask AI Mentor about a picture
            </Text>

            <Pressable
              onPress={() => setCameraVisible(false)}
              style={styles.cameraClose}
            >
              <Text style={styles.cameraCloseText}>✕</Text>
            </Pressable>
          </View>

          <View style={styles.cameraBottom}>
            <Text style={styles.cameraHint}>
              Point your camera at an object, question, diagram or document.
            </Text>

            <Pressable
              style={[
                styles.captureButton,
                !cameraReady && styles.disabledButton,
              ]}
              onPress={capturePhoto}
              disabled={!cameraReady || loading}
            >
              <View style={styles.captureInner} />
            </Pressable>

            <Text style={styles.cameraHint}>
              {cameraReady ? "Tap to capture" : "Opening camera..."}
            </Text>
          </View>
        </View>
      </Modal>
    </>
  );
}

// Inline Markdown formatting.
function renderInlineMarkdown(
  text: string,
  styles: ReturnType<typeof createStyles>
) {
  const tokenPattern = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  const pieces = text.split(tokenPattern).filter(Boolean);

  return pieces.map((piece, index) => {
    if (piece.startsWith("**") && piece.endsWith("**")) {
      return (
        <Text key={index} style={{ fontWeight: "800" }}>
          {piece.slice(2, -2)}
        </Text>
      );
    }

    if (piece.startsWith("`") && piece.endsWith("`")) {
      return (
        <Text key={index} style={styles.aiInlineCode}>
          {piece.slice(1, -1)}
        </Text>
      );
    }

    if (piece.startsWith("*") && piece.endsWith("*")) {
      return (
        <Text key={index} style={{ fontStyle: "italic" }}>
          {piece.slice(1, -1)}
        </Text>
      );
    }

    return <Text key={index}>{piece}</Text>;
  });
}

// Markdown renderer.
function renderAIContent(
  content: string,
  styles: ReturnType<typeof createStyles>
) {
  const lines = content.replace(/\r\n/g, "\n").split("\n");

  const blocks: ReactNode[] = [];
  let paragraph: string[] = [];
  let codeLines: string[] = [];
  let inCode = false;

  const flushParagraph = () => {
    const value = paragraph.join(" ").trim();

    if (value) {
      blocks.push(
        <Text key={`p-${blocks.length}`} style={styles.aiParagraph}>
          {renderInlineMarkdown(value, styles)}
        </Text>
      );
    }

    paragraph = [];
  };

  const flushCode = () => {
    blocks.push(
      <View key={`code-${blocks.length}`} style={styles.aiCodeBlock}>
        <Text selectable style={styles.aiCodeText}>
          {codeLines.join("\n")}
        </Text>
      </View>
    );

    codeLines = [];
  };

  lines.forEach((rawLine) => {
    const line = rawLine.trim();

    if (line.startsWith("```")) {
      flushParagraph();

      if (inCode) {
        flushCode();
        inCode = false;
      } else {
        inCode = true;
      }

      return;
    }

    if (inCode) {
      codeLines.push(rawLine);
      return;
    }

    if (!line) {
      flushParagraph();
      return;
    }

    if (/^---+$/.test(line) || /^\*\*\*+$/.test(line)) {
      flushParagraph();

      blocks.push(
        <View key={`divider-${blocks.length}`} style={styles.aiDivider} />
      );

      return;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);

    if (heading) {
      flushParagraph();

      blocks.push(
        <Text
          key={`heading-${blocks.length}`}
          style={
            heading[1].length === 1
              ? styles.aiHeading
              : styles.aiSubheading
          }
        >
          {renderInlineMarkdown(heading[2], styles)}
        </Text>
      );

      return;
    }

    const bullet = line.match(/^[-*•]\s+(.+)$/);
    const numbered = line.match(/^(\d+)[.)]\s+(.+)$/);

    if (bullet || numbered) {
      flushParagraph();

      blocks.push(
        <View key={`list-${blocks.length}`} style={styles.aiListRow}>
          <Text style={styles.aiBullet}>
            {numbered ? `${numbered[1]}.` : "•"}
          </Text>

          <Text style={styles.aiListText}>
            {renderInlineMarkdown(
              bullet?.[1] ?? numbered?.[2] ?? line,
              styles
            )}
          </Text>
        </View>
      );

      return;
    }

    if (line.startsWith(">")) {
      flushParagraph();

      blocks.push(
        <Text key={`quote-${blocks.length}`} style={styles.aiQuote}>
          {renderInlineMarkdown(line.replace(/^>\s?/, ""), styles)}
        </Text>
      );

      return;
    }

    paragraph.push(line);
  });

  if (inCode) flushCode();
  flushParagraph();

  return <>{blocks}</>;
}

// Styles.
function createStyles(
  colors: typeof import("../constants/theme").lightTheme.colors
) {
  return StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    header: {
      paddingTop: 58,
      paddingBottom: 14,
      paddingHorizontal: 20,
      backgroundColor: colors.primaryDark,
      borderBottomLeftRadius: 24,
      borderBottomRightRadius: 24,
    },
    headerTop: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    headerTitleContainer: {
      flexDirection: "row",
      alignItems: "center",
      flex: 1,
    },
    headerLogo: {
      width: 43,
      height: 43,
      borderRadius: 14,
      backgroundColor: "#FFFFFF",
      justifyContent: "center",
      alignItems: "center",
      marginRight: 11,
    },
    headerLogoText: {
      fontSize: 15,
      fontWeight: "900",
      color: colors.primaryDark,
    },
    headerTitle: {
      fontSize: 23,
      fontWeight: "900",
      color: "#FFFFFF",
    },
    headerSubtitle: {
      marginTop: 4,
      fontSize: 11,
      color: "#E9DDFF",
    },
    headerActions: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
    },
    headerActionButton: {
      width: 38,
      height: 38,
      borderRadius: 12,
      backgroundColor: "rgba(255,255,255,0.16)",
      justifyContent: "center",
      alignItems: "center",
    },
    headerBottom: {
      marginTop: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    headerBottomTitle: {
      color: "#FFFFFF",
      fontSize: 12,
      fontWeight: "700",
      flex: 1,
      marginRight: 8,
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
      fontSize: 10,
      fontWeight: "800",
      color: "#166534",
    },
    messagesContainer: {
      padding: 16,
      paddingBottom: 20,
    },
    quickTitle: {
      fontSize: 20,
      fontWeight: "900",
      color: colors.text,
      marginBottom: 5,
    },
    quickSubtitle: {
      fontSize: 12,
      color: colors.textSecondary,
      marginBottom: 14,
    },
    quickGrid: {
      flexDirection: "row",
      flexWrap: "wrap",
      justifyContent: "space-between",
      marginBottom: 20,
    },
    quickCard: {
      width: "48%",
      backgroundColor: colors.surface,
      borderRadius: 16,
      padding: 14,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },
    pressedCard: {
      opacity: 0.75,
    },
    quickIcon: {
      fontSize: 23,
      marginBottom: 8,
    },
    quickText: {
      fontSize: 12,
      fontWeight: "800",
      color: colors.text,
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
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 8,
    },
    aiAvatarText: {
      color: "#FFFFFF",
      fontSize: 11,
      fontWeight: "900",
    },
    messageBubble: {
      maxWidth: "78%",
      paddingHorizontal: 15,
      paddingVertical: 12,
      borderRadius: 18,
    },
    userBubble: {
      backgroundColor: colors.primary,
      borderBottomRightRadius: 5,
    },
    aiBubble: {
      backgroundColor: colors.surface,
      borderBottomLeftRadius: 5,
      borderWidth: 1,
      borderColor: colors.border,
      maxWidth: "92%",
      paddingHorizontal: 16,
      paddingVertical: 15,
    },
    aiFormattedContent: {
      width: "100%",
    },
    aiHeading: {
      color: colors.text,
      fontSize: 19,
      lineHeight: 26,
      fontWeight: "900",
      marginTop: 5,
      marginBottom: 9,
    },
    aiSubheading: {
      color: colors.text,
      fontSize: 16,
      lineHeight: 23,
      fontWeight: "800",
      marginTop: 11,
      marginBottom: 6,
    },
    aiParagraph: {
      color: colors.text,
      fontSize: 14,
      lineHeight: 22,
      marginBottom: 9,
    },
    aiListRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      marginBottom: 7,
      paddingLeft: 2,
    },
    aiBullet: {
      color: colors.primary,
      fontSize: 15,
      lineHeight: 22,
      fontWeight: "900",
      marginRight: 8,
    },
    aiListText: {
      color: colors.text,
      fontSize: 14,
      lineHeight: 22,
      flex: 1,
    },
    aiCodeBlock: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      padding: 12,
      marginTop: 4,
      marginBottom: 11,
    },
    aiCodeText: {
      color: colors.text,
      fontSize: 12,
      lineHeight: 19,
      fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
    },
    aiInlineCode: {
      color: colors.primary,
      backgroundColor: colors.background,
      fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace",
      fontSize: 12,
    },
    aiQuote: {
      color: colors.textSecondary,
      fontSize: 13,
      lineHeight: 21,
      borderLeftWidth: 3,
      borderLeftColor: colors.primary,
      paddingLeft: 10,
      marginBottom: 10,
    },
    aiDivider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 10,
    },
    voiceTranscriptLabel: {
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 6,
      gap: 5,
    },
    voiceTranscriptText: {
      color: colors.primary,
      fontSize: 10,
      fontWeight: "800",
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    messageImage: {
      width: 230,
      height: 180,
      borderRadius: 13,
      marginBottom: 9,
      backgroundColor: colors.border,
    },
    messageText: {
      fontSize: 14,
      lineHeight: 22,
    },
    userText: {
      color: "#FFFFFF",
    },
    speakButton: {
      marginTop: 9,
      paddingTop: 7,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      alignSelf: "flex-start",
    },
    speakText: {
      fontSize: 12,
      fontWeight: "700",
      color: colors.primary,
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
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 8,
    },
    loadingAvatarText: {
      color: "#FFFFFF",
      fontSize: 10,
      fontWeight: "900",
    },
    thinkingBox: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: 15,
      paddingHorizontal: 13,
      paddingVertical: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },
    loadingText: {
      marginLeft: 8,
      fontSize: 12,
      color: colors.textSecondary,
    },
    inputArea: {
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      paddingHorizontal: 10,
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
      backgroundColor: colors.input,
      borderRadius: 16,
      paddingHorizontal: 12,
      paddingVertical: 12,
      fontSize: 13,
      color: colors.text,
      marginRight: 5,
    },
    toolButton: {
      width: 44,
      height: 46,
      borderRadius: 23,
      backgroundColor: colors.input,
      justifyContent: "center",
      alignItems: "center",
      marginRight: 5,
      borderWidth: 1,
      borderColor: colors.border,
    },
    recordingButton: {
      backgroundColor: "#FEE2E2",
      borderColor: "#EF4444",
    },
    sendButton: {
      width: 46,
      height: 46,
      borderRadius: 23,
      backgroundColor: colors.primary,
      justifyContent: "center",
      alignItems: "center",
    },
    disabledButton: {
      opacity: 0.4,
    },
    inputHint: {
      textAlign: "center",
      marginTop: 7,
      fontSize: 9,
      color: colors.textMuted,
    },
    recordingHint: {
      textAlign: "center",
      marginTop: 5,
      fontSize: 11,
      color: "#DC2626",
      fontWeight: "700",
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: "rgba(0,0,0,0.48)",
      justifyContent: "center",
      alignItems: "center",
      padding: 16,
    },
    historyPanel: {
      width: "100%",
      height: "82%",
      backgroundColor: colors.background,
      borderRadius: 22,
      padding: 18,
    },
    modalHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 18,
    },
    modalTitle: {
      fontSize: 21,
      fontWeight: "900",
      color: colors.text,
    },
    modalSubtitle: {
      fontSize: 11,
      color: colors.textSecondary,
      marginTop: 4,
    },
    modalCloseButton: {
      width: 38,
      height: 38,
      borderRadius: 19,
      backgroundColor: colors.surface,
      alignItems: "center",
      justifyContent: "center",
    },
    newChatButton: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primary,
      paddingVertical: 13,
      borderRadius: 13,
      gap: 8,
    },
    newChatButtonText: {
      color: "#FFFFFF",
      fontSize: 14,
      fontWeight: "800",
    },
    historySectionTitle: {
      color: colors.text,
      fontSize: 14,
      fontWeight: "800",
      marginTop: 22,
      marginBottom: 10,
    },
    historyList: {
      paddingBottom: 20,
    },
    historyItem: {
      flexDirection: "row",
      alignItems: "center",
      padding: 11,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      marginBottom: 9,
    },
    historyItemActive: {
      borderColor: colors.primary,
      backgroundColor: colors.input,
    },
    historyItemIcon: {
      width: 36,
      height: 36,
      borderRadius: 11,
      backgroundColor: colors.background,
      alignItems: "center",
      justifyContent: "center",
      marginRight: 10,
    },
    historyItemContent: {
      flex: 1,
      marginRight: 5,
    },
    historyItemTitle: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "800",
    },
    historyItemDate: {
      color: colors.textMuted,
      fontSize: 10,
      marginTop: 4,
    },
    historyAction: {
      width: 34,
      height: 36,
      alignItems: "center",
      justifyContent: "center",
    },
    historyLoading: {
      padding: 25,
      alignItems: "center",
      gap: 10,
    },
    historyEmptyText: {
      color: colors.textSecondary,
      fontSize: 12,
      textAlign: "center",
      padding: 18,
    },
    renamePanel: {
      width: "100%",
      backgroundColor: colors.background,
      borderRadius: 20,
      padding: 20,
    },
    renameInput: {
      backgroundColor: colors.input,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: 12,
      paddingHorizontal: 13,
      paddingVertical: 12,
      marginTop: 18,
      color: colors.text,
      fontSize: 14,
    },
    renameActions: {
      flexDirection: "row",
      justifyContent: "flex-end",
      marginTop: 18,
      gap: 10,
    },
    cancelButton: {
      paddingHorizontal: 17,
      paddingVertical: 11,
      borderRadius: 11,
      backgroundColor: colors.surface,
    },
    cancelButtonText: {
      color: colors.text,
      fontSize: 13,
      fontWeight: "700",
    },
    saveRenameButton: {
      paddingHorizontal: 20,
      paddingVertical: 11,
      borderRadius: 11,
      backgroundColor: colors.primary,
    },
    saveRenameText: {
      color: "#FFFFFF",
      fontSize: 13,
      fontWeight: "800",
    },
    cameraContainer: {
      flex: 1,
      backgroundColor: "#000000",
    },
    camera: {
      flex: 1,
    },
    cameraHeader: {
      position: "absolute",
      top: 55,
      left: 18,
      right: 18,
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    cameraTitle: {
      color: "#FFFFFF",
      fontSize: 16,
      fontWeight: "800",
      flex: 1,
    },
    cameraClose: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: "rgba(0,0,0,0.65)",
      alignItems: "center",
      justifyContent: "center",
      marginLeft: 10,
    },
    cameraCloseText: {
      color: "#FFFFFF",
      fontSize: 21,
      fontWeight: "800",
    },
    cameraBottom: {
      position: "absolute",
      bottom: 35,
      left: 20,
      right: 20,
      alignItems: "center",
    },
    cameraHint: {
      color: "#FFFFFF",
      fontSize: 12,
      textAlign: "center",
      marginBottom: 15,
    },
    captureButton: {
      width: 76,
      height: 76,
      borderRadius: 38,
      borderWidth: 5,
      borderColor: "#FFFFFF",
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 14,
    },
    captureInner: {
      width: 58,
      height: 58,
      borderRadius: 29,
      backgroundColor: "#FFFFFF",
    },
  });
}
