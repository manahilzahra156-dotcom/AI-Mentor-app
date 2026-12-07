import { supabase } from "./supabase";

export type ChatConversation = {
  id: string;
  user_id: string;
  title: string;
  created_at: string;
  updated_at: string;
};

export type CloudChatMessage = {
  id: string;
  conversation_id: string;
  user_id: string;
  role: "user" | "assistant";
  content: string;
  created_at: string;
};

async function requireUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    throw new Error("Your session has expired. Please log in again.");
  }

  return data.user.id;
}

export async function createChatConversation(
  title = "New Chat"
): Promise<ChatConversation> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from("ai_chat_conversations")
    .insert({ user_id: userId, title: title.trim() || "New Chat" })
    .select("id, user_id, title, created_at, updated_at")
    .single();

  if (error) throw new Error(error.message);
  return data as ChatConversation;
}

export async function listChatConversations(): Promise<ChatConversation[]> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from("ai_chat_conversations")
    .select("id, user_id, title, created_at, updated_at")
    .eq("user_id", userId)
    .order("updated_at", { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as ChatConversation[];
}

export async function listChatMessages(
  conversationId: string
): Promise<CloudChatMessage[]> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from("ai_chat_messages")
    .select("id, conversation_id, user_id, role, content, created_at")
    .eq("conversation_id", conversationId)
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as CloudChatMessage[];
}

export async function addCloudChatMessage(
  conversationId: string,
  role: "user" | "assistant",
  content: string
): Promise<CloudChatMessage> {
  const userId = await requireUserId();
  const { data, error } = await supabase
    .from("ai_chat_messages")
    .insert({
      conversation_id: conversationId,
      user_id: userId,
      role,
      content,
    })
    .select("id, conversation_id, user_id, role, content, created_at")
    .single();

  if (error) throw new Error(error.message);

  const { error: updateError } = await supabase
    .from("ai_chat_conversations")
    .update({ updated_at: new Date().toISOString() })
    .eq("id", conversationId)
    .eq("user_id", userId);

  if (updateError) throw new Error(updateError.message);
  return data as CloudChatMessage;
}

export async function renameChatConversation(
  conversationId: string,
  title: string
): Promise<void> {
  const userId = await requireUserId();
  const cleanTitle = title.trim();
  if (!cleanTitle) throw new Error("Chat title cannot be empty.");

  const { error } = await supabase
    .from("ai_chat_conversations")
    .update({ title: cleanTitle, updated_at: new Date().toISOString() })
    .eq("id", conversationId)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
}

export async function deleteChatConversation(
  conversationId: string
): Promise<void> {
  const userId = await requireUserId();
  const { error } = await supabase
    .from("ai_chat_conversations")
    .delete()
    .eq("id", conversationId)
    .eq("user_id", userId);

  if (error) throw new Error(error.message);
}
