import { create } from 'zustand';
import type { ChatMessage } from '../types';
import { modelRegistry } from '../models/registry';
import { agnesImage21FlashTool } from '../models/agnes-image-21-flash';
import { agnesImage20FlashTool } from '../models/agnes-image-20-flash';
import { senseNovaU1FastTool } from '../models/sensenova-u1-fast';
import { minimaxImage01Tool } from '../models/minimax-image-01';
import { generateConversationTitle } from '../utils';

import type { LLMConfig, LLMProvider } from '../config/llm';

/** 对话信息（用于侧边栏列表） */
export interface ConversationInfo {
  id: string;
  title: string;
  created_at: number;
  updated_at: number;
}

/** 对话详情（包含消息） */
export interface ConversationDetail extends ConversationInfo {
  messages: ChatMessage[];
}

export type ThemeType = 'light' | 'dark' | 'system' | 'ocean' | 'sunset';

export interface ThemeConfig {
  id: ThemeType;
  name: string;
  bgPrimary: string;
  bgSecondary: string;
  bgCard: string;
  bgInput: string;
  textPrimary: string;
  textSecondary: string;
  borderColor: string;
  accentColor: string;
  userBubble: string;
  agentBubble: string;
}

export const themeConfigs: Record<ThemeType, ThemeConfig> = {
  light: {
    id: 'light',
    name: '明亮',
    bgPrimary: '#ffffff',
    bgSecondary: '#f8fafc',
    bgCard: '#f1f5f9',
    bgInput: '#ffffff',
    textPrimary: '#1e293b',
    textSecondary: '#64748b',
    borderColor: '#e2e8f0',
    accentColor: '#7c3aed',
    userBubble: '#7c3aed',
    agentBubble: '#e2e8f0',
  },
  dark: {
    id: 'dark',
    name: '暗黑',
    bgPrimary: '#0f172a',
    bgSecondary: '#1e293b',
    bgCard: '#334155',
    bgInput: '#1e293b',
    textPrimary: '#e2e8f0',
    textSecondary: '#94a3b8',
    borderColor: 'rgba(255,255,255,0.1)',
    accentColor: '#a78bfa',
    userBubble: '#7c3aed',
    agentBubble: 'rgba(255,255,255,0.08)',
  },
  system: {
    id: 'system',
    name: '系统',
    bgPrimary: '#ffffff',
    bgSecondary: '#f8fafc',
    bgCard: '#f1f5f9',
    bgInput: '#ffffff',
    textPrimary: '#1e293b',
    textSecondary: '#64748b',
    borderColor: '#e2e8f0',
    accentColor: '#7c3aed',
    userBubble: '#7c3aed',
    agentBubble: '#e2e8f0',
  },
  ocean: {
    id: 'ocean',
    name: '海洋',
    bgPrimary: '#0c4a6e',
    bgSecondary: '#075985',
    bgCard: '#0369a1',
    bgInput: '#075985',
    textPrimary: '#f0f9ff',
    textSecondary: '#7dd3fc',
    borderColor: 'rgba(255,255,255,0.15)',
    accentColor: '#22d3ee',
    userBubble: '#0891b2',
    agentBubble: 'rgba(255,255,255,0.1)',
  },
  sunset: {
    id: 'sunset',
    name: '日落',
    bgPrimary: '#4c1d95',
    bgSecondary: '#5b21b6',
    bgCard: '#7c3aed',
    bgInput: '#5b21b6',
    textPrimary: '#fdf4ff',
    textSecondary: '#e9d5ff',
    borderColor: 'rgba(255,255,255,0.2)',
    accentColor: '#f472b6',
    userBubble: '#ec4899',
    agentBubble: 'rgba(255,255,255,0.12)',
  },
};

// 注册所有模型
modelRegistry.register(minimaxImage01Tool);
modelRegistry.register(agnesImage21FlashTool);
modelRegistry.register(agnesImage20FlashTool);
modelRegistry.register(senseNovaU1FastTool);


/** 默认选中的模型 */
const DEFAULT_MODEL_ID = 'minimax-image-01';

/** 默认主题 */
const DEFAULT_THEME: ThemeType = 'light';

/** 聊天 Store 状态定义 */
interface ChatState {
  /** 消息列表 */
  messages: ChatMessage[];
  /** 当前选中的模型 ID（不再需要，Agent 自动选择） */
  selectedModelId: string;
  /** 是否正在生成 */
  isGenerating: boolean;
  /** Agnes API Key */
  agnesApiKey: string;
  /** SenseNova API Key */
  sensenovaApiKey: string;
  /** MiniMax API Key */
  minimaxApiKey: string;
  /** LLM API Key */
  llmApiKey: string;
  /** LLM 提供商 */
  llmProvider: LLMProvider;
  /** LLM 配置 */
  llmConfig: LLMConfig;
  /** 参考图 URL 列表（用于多图合成） */
  referenceImageUrls: string[];
  /** 当前参考图 URL（用于图生图，单个） */
  currentReferenceImageUrl: string | null;
  /** 当前主题 */
  theme: ThemeType;
  /** 当前主题配置 */
  themeConfig: ThemeConfig;
  /** 当前对话 ID */
  currentConversationId: string | null;
  /** 对话列表 */
  conversations: ConversationInfo[];
  /** 侧边栏是否打开 */
  sidebarOpen: boolean;

  // Actions
  /** 添加消息 */
  addMessage: (message: ChatMessage) => void;
  /** 移除消息 */
  removeMessage: (id: string) => void;
  /** 设置选中的模型 */
  setSelectedModelId: (id: string) => void;
  /** 设置生成状态 */
  setIsGenerating: (val: boolean) => void;
  /** 设置 Agnes API Key */
  setAgnesApiKey: (key: string) => void;
  /** 设置 SenseNova API Key */
  setSenseNovaApiKey: (key: string) => void;
  /** 设置 MiniMax API Key */
  setMinimaxApiKey: (key: string) => void;
  /** 设置 LLM API Key */
  setLLMApiKey: (key: string) => void;
  /** 设置 LLM 提供商 */
  setLLMProvider: (provider: LLMProvider) => void;
  /** 设置 LLM 配置 */
  setLLMConfig: (config: LLMConfig) => void;
  /** 清空消息 */
  clearMessages: () => void;
  /** 添加参考图 URL */
  addReferenceImageUrl: (url: string) => void;
  /** 移除参考图 URL */
  removeReferenceImageUrl: (url: string) => void;
  /** 清除所有参考图 */
  clearReferenceImages: () => void;
  /** 设置当前参考图（单个） */
  setCurrentReferenceImageUrl: (url: string | null) => void;
  /** 设置主题 */
  setTheme: (theme: ThemeType) => void;
  /** 加载对话列表 */
  loadConversations: () => Promise<void>;
  /** 加载单个对话 */
  loadConversation: (id: string) => Promise<void>;
  /** 创建新对话 */
  createNewConversation: () => Promise<void>;
  /** 保存当前对话 */
  saveCurrentConversation: () => Promise<void>;
  /** 删除对话 */
  deleteConversation: (id: string) => Promise<void>;
  /** 切换侧边栏 */
  toggleSidebar: () => void;
}

/** 初始化 Agnes API Key */
function initAgnesApiKey(): string {
  const stored = localStorage.getItem('agnes_api_key');
  if (stored) return stored;
  const envKey = import.meta.env.VITE_AGNES_API_KEY || '';
  return envKey;
}

/** 初始化 SenseNova API Key */
function initSenseNovaApiKey(): string {
  const stored = localStorage.getItem('sensenova_api_key');
  if (stored) return stored;
  const envKey = import.meta.env.VITE_SENSENOVA_API_KEY || '';
  return envKey;
}

/** 初始化 MiniMax API Key */
function initMinimaxApiKey(): string {
  const stored = localStorage.getItem('minimax_api_key');
  if (stored) return stored;
  const envKey = import.meta.env.VITE_MINIMAX_API_KEY || '';
  return envKey;
}

/** 初始化 LLM API Key */
function initLLMApiKey(): string {
  const stored = localStorage.getItem('llm_api_key');
  if (stored) return stored;
  return '';
}

/** 初始化 LLM 提供商 */
function initLLMProvider(): LLMProvider {
  const stored = localStorage.getItem('llm_provider');
  if (stored && (stored === 'deepseek' || stored === 'qwen' || stored === 'agnes-flash' || stored === 'sensenova-flash' || stored === 'other')) {
    return stored as LLMProvider;
  }
  return 'deepseek'; // 默认使用 DeepSeek
}

/** 初始化 LLM 配置 */
function initLLMConfig(): LLMConfig {
  const provider = initLLMProvider();
  const apiKey = provider === 'agnes-flash' ? initAgnesApiKey() : 
                 provider === 'sensenova-flash' ? initSenseNovaApiKey() : 
                 initLLMApiKey();
  return {
    provider,
    apiKey,
    baseUrl: provider === 'deepseek' ? 'https://api.deepseek.com/v1' : 
             provider === 'qwen' ? 'https://dashscope.aliyuncs.com/api/v1' : 
             provider === 'agnes-flash' ? 'https://apihub.agnes-ai.com/v1' : 
             provider === 'sensenova-flash' ? 'https://token.sensenova.cn/v1' : '',
    model: provider === 'deepseek' ? 'deepseek-chat' : 
           provider === 'qwen' ? 'qwen-turbo' : 
           provider === 'agnes-flash' ? 'agnes-2.0-flash' : 
           provider === 'sensenova-flash' ? 'sensenova-6.7-flash-lite' : '',
  };
}

/** 初始化主题 */
function initTheme(): ThemeType {
  const stored = localStorage.getItem('theme');
  if (stored && (stored === 'light' || stored === 'dark' || stored === 'system' || stored === 'ocean' || stored === 'sunset')) {
    return stored as ThemeType;
  }
  return DEFAULT_THEME;
}

/** 获取主题配置 */
function getThemeConfig(theme: ThemeType): ThemeConfig {
  if (theme === 'system') {
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches) {
      return themeConfigs.dark;
    }
    return themeConfigs.light;
  }
  return themeConfigs[theme];
}

/** 欢迎消息 */
const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  type: 'agent-text',
  content: '欢迎使用 AI 图像工坊！🎨\n\n请描述您想要生成的图片，例如：\n• 帮我生成一只柴犬在樱花树下的图\n• 画一个赛博朋克风格的城市\n• 来一张 16:9 的日落风景图\n\n您还可以说"重新生成"来重试，或"换模型"来切换模型。\n\n💡 默认使用 MiniMax Image 01 模型，上传参考图可进入图生图模式（人像参考）！',
  timestamp: Date.now(),
};

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [WELCOME_MESSAGE],
  selectedModelId: DEFAULT_MODEL_ID,
  isGenerating: false,
  agnesApiKey: initAgnesApiKey(),
  sensenovaApiKey: initSenseNovaApiKey(),
  minimaxApiKey: initMinimaxApiKey(),
  llmApiKey: initLLMApiKey(),
  llmProvider: initLLMProvider(),
  llmConfig: initLLMConfig(),
  referenceImageUrls: [],
  currentReferenceImageUrl: null,
  theme: initTheme(),
  themeConfig: getThemeConfig(initTheme()),
  currentConversationId: null,
  conversations: [],
  sidebarOpen: true,

  addMessage: (message: ChatMessage) => {
    set((state) => ({
      messages: [...state.messages, message],
    }));
  },

  removeMessage: (id: string) => {
    set((state) => ({
      messages: state.messages.filter((m) => m.id !== id),
    }));
  },

  setSelectedModelId: (id: string) => {
    set({ selectedModelId: id });
  },

  setIsGenerating: (val: boolean) => {
    set({ isGenerating: val });
  },

  setAgnesApiKey: (key: string) => {
    localStorage.setItem('agnes_api_key', key);
    set((state) => ({
      agnesApiKey: key,
      llmConfig: state.llmProvider === 'agnes-flash' ? { ...state.llmConfig, apiKey: key } : state.llmConfig,
    }));
  },

  setSenseNovaApiKey: (key: string) => {
    localStorage.setItem('sensenova_api_key', key);
    set((state) => ({
      sensenovaApiKey: key,
      llmConfig: state.llmProvider === 'sensenova-flash' ? { ...state.llmConfig, apiKey: key } : state.llmConfig,
    }));
  },

  setMinimaxApiKey: (key: string) => {
    localStorage.setItem('minimax_api_key', key);
    set({ minimaxApiKey: key });
  },

  setLLMApiKey: (key: string) => {
    localStorage.setItem('llm_api_key', key);
    set((state) => ({
      llmApiKey: key,
      llmConfig: { ...state.llmConfig, apiKey: key },
    }));
  },

  setLLMProvider: (provider: LLMProvider) => {
    localStorage.setItem('llm_provider', provider);
    // 根据提供商获取对应的 API Key
    const state = get();
    const apiKey = provider === 'agnes-flash' ? state.agnesApiKey : 
                   provider === 'sensenova-flash' ? state.sensenovaApiKey : 
                   state.llmApiKey;
    set({
      llmProvider: provider,
      llmConfig: {
        provider,
        apiKey,
        baseUrl: provider === 'deepseek' ? 'https://api.deepseek.com/v1' : 
                 provider === 'qwen' ? 'https://dashscope.aliyuncs.com/api/v1' : 
                 provider === 'agnes-flash' ? 'https://apihub.agnes-ai.com/v1' : 
                 provider === 'sensenova-flash' ? 'https://token.sensenova.cn/v1' : '',
        model: provider === 'deepseek' ? 'deepseek-chat' : 
               provider === 'qwen' ? 'qwen-turbo' : 
               provider === 'agnes-flash' ? 'agnes-2.0-flash' : 
               provider === 'sensenova-flash' ? 'sensenova-6.7-flash-lite' : '',
      },
    });
  },

  setLLMConfig: (config: LLMConfig) => {
    set({ llmConfig: config });
  },

  clearMessages: () => {
    set({ messages: [WELCOME_MESSAGE], currentConversationId: null });
  },

  addReferenceImageUrl: (url: string) => {
    set((state) => ({
      referenceImageUrls: [...state.referenceImageUrls, url],
    }));
  },

  removeReferenceImageUrl: (url: string) => {
    set((state) => ({
      referenceImageUrls: state.referenceImageUrls.filter((u) => u !== url),
    }));
  },

  clearReferenceImages: () => {
    set({ referenceImageUrls: [], currentReferenceImageUrl: null });
  },

  setCurrentReferenceImageUrl: (url: string | null) => {
    set({ currentReferenceImageUrl: url });
  },

  setTheme: (theme: ThemeType) => {
    localStorage.setItem('theme', theme);
    set({ theme, themeConfig: getThemeConfig(theme) });
  },

  // 对话历史相关方法
  loadConversations: async () => {
    try {
      const response = await fetch('http://localhost:3401/api/conversations');
      const data = await response.json();
      if (data.success) {
        set({ conversations: data.data });
      }
    } catch (error) {
      console.error('加载对话列表失败:', error);
    }
  },

  loadConversation: async (id: string) => {
    try {
      const response = await fetch(`http://localhost:3401/api/conversations/${id}`);
      const data = await response.json();
      if (data.success && data.data) {
        // 转换消息格式
        const messages: ChatMessage[] = data.data.messages.map((msg: any) => ({
          id: msg.id,
          type: msg.type as any,
          content: msg.content,
          timestamp: msg.timestamp,
          modelId: msg.model_id,
          prompt: msg.prompt,
          size: msg.size,
          imageUrl: msg.image_url,
          referenceImageUrl: msg.reference_image_url,
          decision: msg.decision ? JSON.parse(msg.decision) : undefined,
        }));
        set({
          messages,
          currentConversationId: id,
        });
      }
    } catch (error) {
      console.error('加载对话失败:', error);
    }
  },

  createNewConversation: async () => {
    // 清空当前消息，创建新对话
    set({
      messages: [WELCOME_MESSAGE],
      currentConversationId: null,
    });
  },

  saveCurrentConversation: async () => {
    const state = get();
    const messages = state.messages.filter((m) => m.id !== 'welcome'); // 排除欢迎消息
    
    if (messages.length === 0) return;

    // 获取第一条用户消息作为标题
    const firstUserMessage = messages.find((m) => m.type === 'user');
    const title = firstUserMessage ? generateConversationTitle(firstUserMessage.content) : '新对话';

    try {
      if (state.currentConversationId) {
        // 更新现有对话的消息
        // 先删除旧消息，再添加新消息
        await fetch(`http://localhost:3401/api/conversations/${state.currentConversationId}/messages`, {
          method: 'DELETE',
        });

        const messagesToSave = messages.map((msg) => ({
          id: msg.id,
          type: msg.type,
          content: msg.content,
          timestamp: msg.timestamp,
          model_id: msg.modelId,
          prompt: msg.prompt,
          size: msg.size,
          image_url: msg.imageUrl,
          reference_image_url: msg.referenceImageUrl,
          decision: msg.decision ? JSON.stringify(msg.decision) : undefined,
        }));

        await fetch(`http://localhost:3401/api/conversations/${state.currentConversationId}/messages/batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ messages: messagesToSave }),
        });

        // 更新对话标题
        await fetch(`http://localhost:3401/api/conversations/${state.currentConversationId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ title }),
        });
      } else {
        // 创建新对话
        const newId = `conv_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
        
        const createResponse = await fetch('http://localhost:3401/api/conversations', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: newId, title }),
        });

        const createData = await createResponse.json();
        if (createData.success) {
          set({ currentConversationId: newId });

          // 批量添加消息
          const messagesToSave = messages.map((msg) => ({
            id: msg.id,
            type: msg.type,
            content: msg.content,
            timestamp: msg.timestamp,
            model_id: msg.modelId,
            prompt: msg.prompt,
            size: msg.size,
            image_url: msg.imageUrl,
            reference_image_url: msg.referenceImageUrl,
            decision: msg.decision ? JSON.stringify(msg.decision) : undefined,
          }));

          await fetch(`http://localhost:3401/api/conversations/${newId}/messages/batch`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ messages: messagesToSave }),
          });
        }
      }

      // 刷新对话列表
      get().loadConversations();
    } catch (error) {
      console.error('保存对话失败:', error);
    }
  },

  deleteConversation: async (id: string) => {
    try {
      await fetch(`http://localhost:3401/api/conversations/${id}`, {
        method: 'DELETE',
      });

      // 刷新对话列表
      get().loadConversations();

      // 如果删除的是当前对话，清空消息
      const state = get();
      if (state.currentConversationId === id) {
        set({
          messages: [WELCOME_MESSAGE],
          currentConversationId: null,
        });
      }
    } catch (error) {
      console.error('删除对话失败:', error);
    }
  },

  toggleSidebar: () => {
    set((state) => ({ sidebarOpen: !state.sidebarOpen }));
  },
}));
