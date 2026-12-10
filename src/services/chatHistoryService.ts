
import * as Crypto from "expo-crypto";
import {
  getCachedUserId,
  saveCachedUserId,
} from "./authStorage";
import { database } from "./database";
import { supabase } from "./supabase";
import { getSupabaseSession } from "./supabaseAuth";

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
  image_uri?: string | null;
};

type LocalConversation = ChatConversation & {
  sync_status: string;
  deleted_at: string | null;
};

type LocalMessage = CloudChatMessage & {
  sync_status: string;
};

let syncPromise: Promise<void> | null = null;

/**
 * Get the current account ID.
 * Uses the cached ID when the device is offline.
 */
async function requireUserId(): Promise<string> {
  try {
    const session = await getSupabaseSession();

    if (session?.user?.id) {
      await saveCachedUserId(session.user.id);
      return session.user.id;
    }
  } catch {
    // Continue with the cached account ID.
  }

  const cachedUserId = await getCachedUserId();

  if (!cachedUserId) {
    throw new Error("Please log in before using chat history.");
  }

  return cachedUserId;
}

/**
 * Synchronize pending local changes with Supabase.
 *
 * Local database operations never depend on this function succeeding.
 * Only one synchronization operation runs at a time.
 */
export async function syncChatHistory(): Promise<void> {
  if (syncPromise) {
    return syncPromise;
  }

  syncPromise = (async () => {
    try {
      const session = await getSupabaseSession();

      if (!session?.user?.id) {
        return;
      }

      const userId = session.user.id;
      await saveCachedUserId(userId);

      // 1. Synchronize deleted conversations.
      const deletedConversations =
        await database.getAllAsync<LocalConversation>(
          `SELECT *
           FROM local_chat_conversations
           WHERE user_id = ?
           AND deleted_at IS NOT NULL`,
          userId
        );

      for (const conversation of deletedConversations) {
        const { error } = await supabase
          .from("ai_chat_conversations")
          .delete()
          .eq("id", conversation.id)
          .eq("user_id", userId);

        if (error) {
          throw error;
        }

        // Delete local conversation after cloud deletion succeeds.
        await database.runAsync(
          `DELETE FROM local_chat_conversations
           WHERE id = ? AND user_id = ?`,
          conversation.id,
          userId
        );
      }

      // 2. Upload pending conversations.
      const pendingConversations =
        await database.getAllAsync<LocalConversation>(
          `SELECT *
           FROM local_chat_conversations
           WHERE user_id = ?
           AND deleted_at IS NULL
           AND sync_status = 'pending'`,
          userId
        );

      for (const conversation of pendingConversations) {
        const { error } = await supabase
          .from("ai_chat_conversations")
          .upsert(
            {
              id: conversation.id,
              user_id: userId,
              title: conversation.title,
              created_at: conversation.created_at,
              updated_at: conversation.updated_at,
            },
            { onConflict: "id" }
          );

        if (error) {
          throw error;
        }

        await database.runAsync(
          `UPDATE local_chat_conversations
           SET sync_status = 'synced'
           WHERE id = ? AND user_id = ?`,
          conversation.id,
          userId
        );
      }

      // 3. Upload pending messages.
      // Messages belonging to deleted conversations are excluded.
      const pendingMessages =
        await database.getAllAsync<LocalMessage>(
          `SELECT m.*
           FROM local_chat_messages m
           INNER JOIN local_chat_conversations c
             ON c.id = m.conversation_id
           WHERE m.user_id = ?
           AND m.sync_status = 'pending'
           AND c.deleted_at IS NULL`,
          userId
        );

      for (const message of pendingMessages) {
        const { error } = await supabase
          .from("ai_chat_messages")
          .upsert(
            {
              id: message.id,
              conversation_id: message.conversation_id,
              user_id: userId,
              role: message.role,
              content: message.content,
              created_at: message.created_at,
            },
            { onConflict: "id" }
          );

        if (error) {
          throw error;
        }

        await database.runAsync(
          `UPDATE local_chat_messages
           SET sync_status = 'synced'
           WHERE id = ? AND user_id = ?`,
          message.id,
          userId
        );
      }

      // 4. Download conversations from Supabase.
      const {
        data: cloudConversations,
        error: conversationError,
      } = await supabase
        .from("ai_chat_conversations")
        .select("id, user_id, title, created_at, updated_at")
        .eq("user_id", userId)
        .order("updated_at", { ascending: false });

      if (conversationError) {
        throw conversationError;
      }

      for (const conversation of cloudConversations ?? []) {
        await database.runAsync(
          `INSERT OR IGNORE INTO local_chat_conversations
           (id, user_id, title, created_at, updated_at, sync_status)
           VALUES (?, ?, ?, ?, ?, 'synced')`,
          conversation.id,
          conversation.user_id,
          conversation.title,
          conversation.created_at,
          conversation.updated_at
        );

        // Do not overwrite pending local changes.
        await database.runAsync(
          `UPDATE local_chat_conversations
           SET title = ?,
               updated_at = ?,
               sync_status = 'synced'
           WHERE id = ?
           AND user_id = ?
           AND sync_status = 'synced'
           AND deleted_at IS NULL`,
          conversation.title,
          conversation.updated_at,
          conversation.id,
          userId
        );
      }

      // 5. Download cloud messages.
      const { data: cloudMessages, error: messageError } =
        await supabase
          .from("ai_chat_messages")
          .select(
            "id, conversation_id, user_id, role, content, created_at"
          )
          .eq("user_id", userId)
          .order("created_at", { ascending: true });

      if (messageError) {
        throw messageError;
      }

      for (const message of cloudMessages ?? []) {
        // Preserve local image_uri values and pending local messages.
        await database.runAsync(
          `INSERT OR IGNORE INTO local_chat_messages
           (id, conversation_id, user_id, role, content,
            created_at, sync_status)
           VALUES (?, ?, ?, ?, ?, ?, 'synced')`,
          message.id,
          message.conversation_id,
          message.user_id,
          message.role,
          message.content,
          message.created_at
        );
      }

      console.log("Chat history synchronization completed.");
    } catch (error) {
      console.log(
        "Chat synchronization unavailable. Local history is preserved.",
        error
      );
    }
  })();

  try {
    await syncPromise;
  } finally {
    syncPromise = null;
  }
}

/**
 * Create a conversation locally.
 */
export async function createChatConversation(
  title = "New Chat"
): Promise<ChatConversation> {
  const userId = await requireUserId();
  const now = new Date().toISOString();

  const conversation: ChatConversation = {
    id: Crypto.randomUUID(),
    user_id: userId,
    title: title.trim() || "New Chat",
    created_at: now,
    updated_at: now,
  };

  await database.runAsync(
    `INSERT INTO local_chat_conversations
     (id, user_id, title, created_at, updated_at, sync_status)
     VALUES (?, ?, ?, ?, ?, 'pending')`,
    conversation.id,
    conversation.user_id,
    conversation.title,
    conversation.created_at,
    conversation.updated_at
  );

  // Save locally first; synchronize in the background.
  void syncChatHistory();

  return conversation;
}

/**
 * Return local conversations immediately.
 */
export async function listChatConversations(): Promise<
  ChatConversation[]
> {
  const userId = await requireUserId();

  const conversations =
    await database.getAllAsync<ChatConversation>(
      `SELECT id, user_id, title, created_at, updated_at
       FROM local_chat_conversations
       WHERE user_id = ?
       AND deleted_at IS NULL
       ORDER BY updated_at DESC`,
      userId
    );

  // Do not make the history screen wait for the internet.
  void syncChatHistory();

  return conversations;
}

/**
 * Return messages from local SQLite immediately.
 */
export async function listChatMessages(
  conversationId: string
): Promise<CloudChatMessage[]> {
  const userId = await requireUserId();

  const messages = await database.getAllAsync<CloudChatMessage>(
    `SELECT id, conversation_id, user_id, role, content,
            created_at, image_uri
     FROM local_chat_messages
     WHERE conversation_id = ?
     AND user_id = ?
     ORDER BY created_at ASC`,
    conversationId,
    userId
  );

  void syncChatHistory();

  return messages;
}

/**
 * Save a message locally before attempting cloud synchronization.
 *
 * image_uri is stored locally. It is not uploaded to Supabase.
 */
export async function addCloudChatMessage(
  conversationId: string,
  role: "user" | "assistant",
  content: string,
  imageUri: string | null = null
): Promise<CloudChatMessage> {
  const userId = await requireUserId();
  const now = new Date().toISOString();

  const conversation =
    await database.getFirstAsync<{ id: string }>(
      `SELECT id
       FROM local_chat_conversations
       WHERE id = ?
       AND user_id = ?
       AND deleted_at IS NULL`,
      conversationId,
      userId
    );

  if (!conversation) {
    throw new Error("Conversation not found.");
  }

  const message: CloudChatMessage = {
    id: Crypto.randomUUID(),
    conversation_id: conversationId,
    user_id: userId,
    role,
    content,
    created_at: now,
    image_uri: imageUri,
  };

  await database.runAsync(
    `INSERT INTO local_chat_messages
     (id, conversation_id, user_id, role, content,
      created_at, image_uri, sync_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')`,
    message.id,
    message.conversation_id,
    message.user_id,
    message.role,
    message.content,
    message.created_at,
    message.image_uri ?? null
  );

  await database.runAsync(
    `UPDATE local_chat_conversations
     SET updated_at = ?,
         sync_status = 'pending'
     WHERE id = ?
     AND user_id = ?
     AND deleted_at IS NULL`,
    now,
    conversationId,
    userId
  );

  // The message is already saved locally.
  void syncChatHistory();

  return message;
}

/**
 * Rename a conversation locally.
 */
export async function renameChatConversation(
  conversationId: string,
  title: string
): Promise<void> {
  const userId = await requireUserId();
  const cleanTitle = title.trim();

  if (!cleanTitle) {
    throw new Error("Chat title cannot be empty.");
  }

  const now = new Date().toISOString();

  const result = await database.runAsync(
    `UPDATE local_chat_conversations
     SET title = ?,
         updated_at = ?,
         sync_status = 'pending'
     WHERE id = ?
     AND user_id = ?
     AND deleted_at IS NULL`,
    cleanTitle,
    now,
    conversationId,
    userId
  );

  if (result.changes === 0) {
    throw new Error("Conversation not found.");
  }

  void syncChatHistory();
}

/**
 * Mark a conversation as deleted locally.
 * Cloud deletion happens during synchronization.
 */
export async function deleteChatConversation(
  conversationId: string
): Promise<void> {
  const userId = await requireUserId();
  const now = new Date().toISOString();

  const result = await database.runAsync(
    `UPDATE local_chat_conversations
     SET deleted_at = ?,
         sync_status = 'pending_delete'
     WHERE id = ?
     AND user_id = ?
     AND deleted_at IS NULL`,
    now,
    conversationId,
    userId
  );

  if (result.changes === 0) {
    throw new Error("Conversation not found.");
  }

  void syncChatHistory();
}
