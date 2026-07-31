/**
 * API 服务配置
 */

export interface AgentConfig {
  /** LLM API Key */
  llmApiKey: string;
  /** LLM 提供商 */
  llmProvider: 'deepseek' | 'qwen' | 'other';
  /** LLM Base URL */
  llmBaseUrl: string;
  /** LLM 模型名称 */
  llmModel: string;
  /** Agnes API Key */
  agnesApiKey?: string;
  /** SenseNova API Key */
  sensenovaApiKey?: string;
  /** MiniMax API Key */
  minimaxApiKey?: string;
}

/** 默认配置 */
export const DEFAULT_CONFIG: AgentConfig = {
  llmApiKey: process.env.LLM_API_KEY || '',
  llmProvider: (process.env.LLM_PROVIDER as any) || 'deepseek',
  llmBaseUrl: process.env.LLM_BASE_URL || 'https://api.deepseek.com/v1',
  llmModel: process.env.LLM_MODEL || 'deepseek-chat',
  agnesApiKey: process.env.AGNES_API_KEY || '',
  sensenovaApiKey: process.env.SENSENOVA_API_KEY || '',
  minimaxApiKey: process.env.MINIMAX_API_KEY || '',
};

/** 获取 LLM Base URL */
export function getLLMBaseUrl(provider: string): string {
  switch (provider) {
    case 'deepseek':
      return 'https://api.deepseek.com/v1';
    case 'qwen':
      return 'https://dashscope.aliyuncs.com/api/v1';
    default:
      return process.env.LLM_BASE_URL || 'https://api.deepseek.com/v1';
  }
}

/** 获取默认模型 */
export function getDefaultLLMModel(provider: string): string {
  switch (provider) {
    case 'deepseek':
      return 'deepseek-chat';
    case 'qwen':
      return 'qwen-turbo';
    default:
      return process.env.LLM_MODEL || 'deepseek-chat';
  }
}
