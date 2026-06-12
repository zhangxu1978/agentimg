/**
 * 对话历史服务
 *
 * 提供对话和消息的 CRUD 操作
 */

import db from './database';

/** 对话信息 */
export interface Conversation {
  id: string;
  title: string;
  created_at: number;
  updated_at: number;
}

/** 消息信息 */
export interface Message {
  id: string;
  conversation_id: string;
  type: string;
  content: string;
  timestamp: number;
  model_id?: string;
  prompt?: string;
  size?: string;
  image_url?: string;
  reference_image_url?: string;
  decision?: string;
}

/** 对话详情（包含消息） */
export interface ConversationDetail extends Conversation {
  messages: Message[];
}

/**
 * 创建新对话
 */
export function createConversation(id: string, title: string): Conversation {
  const now = Date.now();
  const stmt = db.prepare(`
    INSERT INTO conversations (id, title, created_at, updated_at)
    VALUES (?, ?, ?, ?)
  `);
  stmt.run(id, title, now, now);

  return {
    id,
    title,
    created_at: now,
    updated_at: now,
  };
}

/**
 * 获取所有对话列表（按更新时间倒序）
 */
export function getAllConversations(): Conversation[] {
  const stmt = db.prepare(`
    SELECT id, title, created_at, updated_at
    FROM conversations
    ORDER BY updated_at DESC
  `);
  return stmt.all() as Conversation[];
}

/**
 * 获取单个对话详情（包含消息）
 */
export function getConversationById(id: string): ConversationDetail | null {
  // 获取对话信息
  const convStmt = db.prepare(`
    SELECT id, title, created_at, updated_at
    FROM conversations
    WHERE id = ?
  `);
  const conversation = convStmt.get(id) as Conversation | undefined;

  if (!conversation) {
    return null;
  }

  // 获取消息列表
  const msgStmt = db.prepare(`
    SELECT id, conversation_id, type, content, timestamp, model_id, prompt, size, image_url, reference_image_url, decision
    FROM messages
    WHERE conversation_id = ?
    ORDER BY timestamp ASC
  `);
  const messages = msgStmt.all(id) as Message[];

  return {
    ...conversation,
    messages,
  };
}

/**
 * 更新对话标题和更新时间
 */
export function updateConversation(id: string, title?: string): Conversation | null {
  const now = Date.now();
  const stmt = db.prepare(`
    UPDATE conversations
    SET title = COALESCE(?, title), updated_at = ?
    WHERE id = ?
  `);
  stmt.run(title, now, id);

  // 返回更新后的对话
  const convStmt = db.prepare(`
    SELECT id, title, created_at, updated_at
    FROM conversations
    WHERE id = ?
  `);
  const result = convStmt.get(id) as Conversation | undefined;
  return result || null;
}

/**
 * 删除对话（消息会自动删除，因为设置了 CASCADE）
 */
export function deleteConversation(id: string): boolean {
  const stmt = db.prepare(`
    DELETE FROM conversations
    WHERE id = ?
  `);
  const result = stmt.run(id);
  return result.changes > 0;
}

/**
 * 添加消息到对话
 */
export function addMessage(message: Message): Message {
  const stmt = db.prepare(`
    INSERT INTO messages (id, conversation_id, type, content, timestamp, model_id, prompt, size, image_url, reference_image_url, decision)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  stmt.run(
    message.id,
    message.conversation_id,
    message.type,
    message.content,
    message.timestamp,
    message.model_id || null,
    message.prompt || null,
    message.size || null,
    message.image_url || null,
    message.reference_image_url || null,
    message.decision || null
  );

  // 更新对话的更新时间
  updateConversation(message.conversation_id);

  return message;
}

/**
 * 批量添加消息
 */
export function addMessages(messages: Message[]): void {
  const stmt = db.prepare(`
    INSERT INTO messages (id, conversation_id, type, content, timestamp, model_id, prompt, size, image_url, reference_image_url, decision)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((msgs: Message[]) => {
    for (const msg of msgs) {
      stmt.run(
        msg.id,
        msg.conversation_id,
        msg.type,
        msg.content,
        msg.timestamp,
        msg.model_id || null,
        msg.prompt || null,
        msg.size || null,
        msg.image_url || null,
        msg.reference_image_url || null,
        msg.decision || null
      );
    }
  });

  insertMany(messages);

  // 更新对话的更新时间
  if (messages.length > 0) {
    updateConversation(messages[0].conversation_id);
  }
}

/**
 * 删除消息
 */
export function deleteMessage(id: string): boolean {
  // 先获取消息所属的对话ID
  const getStmt = db.prepare(`
    SELECT conversation_id FROM messages WHERE id = ?
  `);
  const msg = getStmt.get(id) as { conversation_id: string } | undefined;

  if (!msg) {
    return false;
  }

  // 删除消息
  const deleteStmt = db.prepare(`
    DELETE FROM messages WHERE id = ?
  `);
  deleteStmt.run(id);

  // 更新对话的更新时间
  updateConversation(msg.conversation_id);

  return true;
}

/**
 * 清空对话的所有消息
 */
export function clearMessages(conversationId: string): boolean {
  const stmt = db.prepare(`
    DELETE FROM messages WHERE conversation_id = ?
  `);
  stmt.run(conversationId);

  // 更新对话的更新时间
  updateConversation(conversationId);

  return true;
}