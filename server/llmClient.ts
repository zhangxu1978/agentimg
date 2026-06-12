/**
 * LLM API 客户端（Node.js 版本）
 */

export interface LLMMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface LLMResponse {
  choices: Array<{
    message: {
      role: string;
      content: string;
    };
  }>;
  error?: {
    message: string;
  };
}

/**
 * 调用 LLM API
 */
export async function callLLM(
  apiKey: string,
  baseUrl: string,
  model: string,
  messages: LLMMessage[]
): Promise<string> {
  if (!apiKey) {
    throw new Error('LLM API Key 未设置');
  }

  const url = `${baseUrl}/chat/completions`;

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 2000,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(`LLM API 请求失败 (${response.status}): ${errorData?.error?.message || response.statusText}`);
  }

  const data: LLMResponse = await response.json();

  if (data.error) {
    throw new Error(`LLM API 错误: ${data.error.message}`);
  }

  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error('LLM 返回内容为空');
  }

  return content;
}
