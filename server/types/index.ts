/**
 * Agent API 服务类型定义
 */

export interface GenerateRequest {
  /** 用户需求描述 */
  prompt: string;
  /** 参考图 URL（可选，用于图生图） */
  referenceImageUrl?: string;
  /** 多个参考图 URL（可选，用于多图合成） */
  referenceImageUrls?: string[];
  /** LLM 提供商 */
  llmProvider?: 'deepseek' | 'qwen' | 'other';
  /** 指定使用的生图模型（可选，不指定则由 Agent 自动选择） */
  model?: 'agnes-image-2.0-flash' | 'agnes-image-2.1-flash' | 'sensenova-u1-fast';
}

export interface GenerateResponse {
  /** 是否成功 */
  success: boolean;
  /** 错误信息（失败时返回） */
  error?: string;
  /** 生成结果（成功时返回） */
  data?: {
    /** 生成的图片 URL */
    imageUrl: string;
    /** 使用的模型 */
    model: string;
    /** 选择该模型的原因 */
    reason: string;
    /** Prompt 优化后的描述 */
    prompt: string;
    /** 图片尺寸 */
    size: string;
  };
}

export interface HealthCheckResponse {
  status: 'ok';
  timestamp: number;
  version: string;
}
