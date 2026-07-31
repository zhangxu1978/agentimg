/**
 * HTTP 请求客户端封装
 *
 * 为多个图像生成 API 提供统一的请求方法。
 * 请求通过 Vite 代理转发到对应的 API 服务器。
 */

import { getModelConfig } from '../config/models';

/** 获取指定模型的 API Key */
function getApiKey(storageKey: string, envKey: string): string {
  const storedKey = localStorage.getItem(storageKey);
  if (storedKey) return storedKey;
  const envKeyValue = import.meta.env[envKey] || '';
  return envKeyValue;
}

/** 根据模型 ID 获取对应的 API Key */
function getApiKeyByModelId(modelId: string): string {
  const config = getModelConfig(modelId);
  if (!config) {
    throw new Error(`模型 "${modelId}" 配置不存在`);
  }
  return getApiKey(config.apiKeyStorageKey, config.apiKeyEnvKey);
}

/** 通用请求函数 */
async function request<T>(
  method: 'GET' | 'POST',
  apiEndpoint: string,
  path: string,
  apiKey: string,
  body?: unknown
): Promise<T> {
  if (!apiKey) {
    throw new Error('API Key 未设置，请在左侧面板输入 API Key');
  }

  const url = `${apiEndpoint}${path}`;
  const options: RequestInit = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
  };

  if (body && method === 'POST') {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(url, options);

  if (!response.ok) {
    let errorMsg = `请求失败 (${response.status})`;
    try {
      const errorData = await response.json();
      errorMsg = errorData?.error?.message || errorData?.message || errorMsg;
    } catch {
      // 无法解析错误体，使用默认消息
    }
    throw new Error(errorMsg);
  }

  const data = await response.json();
  return data as T;
}

/** 创建指定模型的 API 客户端 */
function createApiClient(modelId: string) {
  const config = getModelConfig(modelId);
  if (!config) {
    throw new Error(`模型 "${modelId}" 配置不存在`);
  }

  return {
    /** 发送 GET 请求 */
    get<T>(path: string): Promise<T> {
      const apiKey = getApiKeyByModelId(modelId);
      return request<T>('GET', config.apiEndpoint, path, apiKey);
    },

    /** 发送 POST 请求 */
    post<TReq, TRes>(path: string, body: TReq): Promise<TRes> {
      const apiKey = getApiKeyByModelId(modelId);
      return request<TRes>('POST', config.apiEndpoint, path, apiKey, body);
    },
  };
}

/** Agnes API 客户端（用于 agnes-image-2.0-flash 和 agnes-image-2.1-flash） */
export const agnesApiClient = createApiClient('agnes-image-2.0-flash');

/** SenseNova API 客户端（用于 sensenova-u1-fast） */
export const sensenovaApiClient = createApiClient('sensenova-u1-fast');

/** MiniMax API 客户端（用于 minimax-image-01） */
export const minimaxApiClient = createApiClient('minimax-image-01');

/** 根据模型 ID 获取对应的 API 客户端 */
export function getApiClientByModelId(modelId: string) {
  const config = getModelConfig(modelId);
  if (!config) {
    throw new Error(`模型 "${modelId}" 配置不存在`);
  }

  // 根据服务商返回对应的客户端
  if (config.provider === 'Sapiens AI') {
    return agnesApiClient;
  } else if (config.provider === 'SenseNova') {
    return sensenovaApiClient;
  } else if (config.provider === 'MiniMax') {
    return minimaxApiClient;
  }

  // 如果是新的服务商，动态创建客户端
  return createApiClient(modelId);
}
