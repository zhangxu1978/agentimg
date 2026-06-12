/**
 * LLM 配置文件
 *
 * 只支持国内模型，使用 OpenAI 兼容 API
 */

/** LLM 提供商 */
export type LLMProvider = 'deepseek' | 'qwen' | 'agnes-flash' | 'sensenova-flash' | 'other';

/** LLM 配置 */
export interface LLMConfig {
  /** 提供商 */
  provider: LLMProvider;
  /** API Key */
  apiKey: string;
  /** API Base URL */
  baseUrl: string;
  /** 模型名称 */
  model: string;
}

/** 国内 LLM 提供商配置 */
export const LLM_PROVIDERS: Record<LLMProvider, { name: string; baseUrl: string; models: string[] }> = {
  deepseek: {
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    models: ['deepseek-chat', 'deepseek-coder'],
  },
  qwen: {
    name: 'Qwen（通义千问）',
    baseUrl: 'https://dashscope.aliyuncs.com/api/v1',
    models: ['qwen-turbo', 'qwen-plus', 'qwen-max'],
  },
  'agnes-flash': {
    name: 'Agnes 2.0 Flash',
    baseUrl: 'https://apihub.agnes-ai.com/v1',
    models: ['agnes-2.0-flash'],
  },
  'sensenova-flash': {
    name: 'SenseNova 6.7 Flash Lite',
    baseUrl: 'https://token.sensenova.cn/v1',
    models: ['sensenova-6.7-flash-lite','deepseek-v4-flash'],
  },
  other: {
    name: '其他（自定义）',
    baseUrl: '',
    models: [],
  },
};

/** 获取默认 LLM 配置 */
export function getDefaultLLMConfig(): LLMConfig {
  return {
    provider: 'deepseek',
    apiKey: '',
    baseUrl: LLM_PROVIDERS.deepseek.baseUrl,
    model: 'deepseek-chat',
  };
}

/** 根据提供商获取配置 */
export function getLLMConfigByProvider(provider: LLMProvider, apiKey?: string): LLMConfig {
  const providerConfig = LLM_PROVIDERS[provider];
  return {
    provider,
    apiKey: apiKey || '',
    baseUrl: providerConfig.baseUrl,
    model: providerConfig.models[0] || '',
  };
}