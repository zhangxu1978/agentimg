import { create } from 'zustand';
import type { ChatMessage } from '../types';
import { modelRegistry } from '../models/registry';
import { agnesImage21FlashTool } from '../models/agnes-image-21-flash';
import { agnesImage20FlashTool } from '../models/agnes-image-20-flash';
import { senseNovaU1FastTool } from '../models/sensenova-u1-fast';
import { getAllModelConfigs } from '../config/models';
import type { LLMConfig, LLMProvider } from '../config/llm';

// 注册所有模型
modelRegistry.register(agnesImage21FlashTool);
modelRegistry.register(agnesImage20FlashTool);
modelRegistry.register(senseNovaU1FastTool);

/** 默认选中的模型 */
const DEFAULT_MODEL_ID = 'agnes-image-21-flash';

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

/** 初始化 LLM API Key */
function initLLMApiKey(): string {
  const stored = localStorage.getItem('llm_api_key');
  if (stored) return stored;
  return '';
}

/** 初始化 LLM 提供商 */
function initLLMProvider(): LLMProvider {
  const stored = localStorage.getItem('llm_provider');
  if (stored && (stored === 'deepseek' || stored === 'qwen' || stored === 'other')) {
    return stored as LLMProvider;
  }
  return 'deepseek'; // 默认使用 DeepSeek
}

/** 初始化 LLM 配置 */
function initLLMConfig(): LLMConfig {
  const provider = initLLMProvider();
  const apiKey = initLLMApiKey();
  return {
    provider,
    apiKey,
    baseUrl: provider === 'deepseek' ? 'https://api.deepseek.com' : provider === 'qwen' ? 'https://dashscope.aliyuncs.com/api/v1' : '',
    model: provider === 'deepseek' ? 'deepseek-v4-flash' : provider === 'qwen' ? 'qwen-turbo' : '',
  };
}

/** 欢迎消息 */
const WELCOME_MESSAGE: ChatMessage = {
  id: 'welcome',
  type: 'agent-text',
  content: '欢迎使用 AI 图像工坊！🎨\n\n请描述您想要生成的图片，例如：\n• 帮我生成一只柴犬在樱花树下的图\n• 画一个赛博朋克风格的城市\n• 来一张 16:9 的日落风景图\n\n您还可以说"重新生成"来重试，或"换模型"来切换模型。\n\n💡 上传参考图可进入图生图模式，基于参考图生成新图！',
  timestamp: Date.now(),
};

export const useChatStore = create<ChatState>((set) => ({
  messages: [WELCOME_MESSAGE],
  selectedModelId: DEFAULT_MODEL_ID,
  isGenerating: false,
  agnesApiKey: initAgnesApiKey(),
  sensenovaApiKey: initSenseNovaApiKey(),
  llmApiKey: initLLMApiKey(),
  llmProvider: initLLMProvider(),
  llmConfig: initLLMConfig(),
  referenceImageUrls: [],
  currentReferenceImageUrl: null,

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
    set({ agnesApiKey: key });
  },

  setSenseNovaApiKey: (key: string) => {
    localStorage.setItem('sensenova_api_key', key);
    set({ sensenovaApiKey: key });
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
    set((state) => ({
      llmProvider: provider,
      llmConfig: {
        ...state.llmConfig,
        provider,
        baseUrl: provider === 'deepseek' ? 'https://api.deepseek.com/v1' : provider === 'qwen' ? 'https://dashscope.aliyuncs.com/api/v1' : '',
        model: provider === 'deepseek' ? 'deepseek-chat' : provider === 'qwen' ? 'qwen-turbo' : '',
      },
    }));
  },

  setLLMConfig: (config: LLMConfig) => {
    set({ llmConfig: config });
  },

  clearMessages: () => {
    set({ messages: [WELCOME_MESSAGE] });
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
}));
