/**
 * LLM API 客户端
 *
 * 使用 fetch API 调用国内模型的 OpenAI 兼容 API
 */

import type { LLMConfig } from '../config/llm';

/** 消息格式 */
export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** LLM API 响应 */
interface LLMResponse {
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
  }>;
}

/**
 * 调用 LLM API
 *
 * @param config LLM 配置
 * @param messages 消息列表
 * @returns LLM 返回的内容
 */
export async function callLLM(config: LLMConfig, messages: LLMMessage[]): Promise<string> {
  if (!config.apiKey) {
    throw new Error('LLM API Key 未设置，请先配置 API Key');
  }

  if (!config.baseUrl) {
    throw new Error('LLM API Base URL 未设置');
  }

  if (!config.model) {
    throw new Error('LLM 模型名称未设置');
  }

  // 构建请求 URL
  const url = `${config.baseUrl}/chat/completions`;

  // 构建请求体
  const requestBody = {
    model: config.model,
    messages: messages,
    temperature: 0.7, // 控制创造性
    max_tokens: 2000, // 最大输出长度
  };

  // 发送请求
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify(requestBody),
  });

  // 检查响应状态
  if (!response.ok) {
    let errorMsg = `LLM API 请求失败 (${response.status})`;
    try {
      const errorData = await response.json();
      errorMsg = errorData?.error?.message || errorData?.message || errorMsg;
    } catch {
      // 无法解析错误体，使用默认消息
    }
    throw new Error(errorMsg);
  }

  // 解析响应
  const data: LLMResponse = await response.json();

  // 提取返回内容
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('LLM 返回内容为空');
  }

  return content;
}