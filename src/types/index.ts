/** 图像生成模型 Tool 的统一接口 */
export interface ImageModelTool {
  /** 唯一标识，如 "agnes-image-21-flash" */
  id: string;
  /** 展示名称 */
  name: string;
  /** 模型描述 */
  description: string;
  /** 支持的尺寸列表 */
  supportedSizes: string[];
  /** 模型图标颜色（用于侧边栏区分） */
  color: string;
  /** 执行图像生成 */
  execute(params: GenerateParams): Promise<GenerateResult>;
}

/** 图像生成请求参数 */
export interface GenerateParams {
  /** 图像描述 prompt */
  prompt: string;
  /** 图像尺寸，如 "1024x1024" */
  size?: string;
  /** 参考图 URL（单个，用于图生图） */
  referenceImageUrl?: string;
  /** 多个参考图 URL（用于多图合成） */
  referenceImageUrls?: string[];
  /** 允许扩展参数 */
  [key: string]: unknown;
}

/** 图像生成结果 */
export interface GenerateResult {
  /** 生成图片的 URL */
  url: string;
  /** 使用的模型名 */
  model: string;
  /** 额外元数据 */
  metadata?: Record<string, unknown>;
}

/** 聊天消息类型 */
export type ChatMessageType = 'user' | 'agent-text' | 'agent-image' | 'agent-error' | 'agent-decision';

/** 聊天消息 */
export interface ChatMessage {
  /** 消息唯一 ID */
  id: string;
  /** 消息类型 */
  type: ChatMessageType;
  /** 消息内容（文字或图片 URL） */
  content: string;
  /** 时间戳 */
  timestamp: number;
  /** 关联的模型 ID（图片消息用） */
  modelId?: string;
  /** 关联的 prompt（图片消息用，方便重新生成） */
  prompt?: string;
  /** 关联的 size（图片消息用，方便重新生成） */
  size?: string;
  /** 图片 URL（生成图片时） */
  imageUrl?: string;
  /** 参考图 URL（用户上传时） */
  referenceImageUrl?: string;
  /** Agent 决策（agent-decision 类型时） */
  decision?: {
    tool: string;
    reason: string;
    parameters: {
      prompt: string;
      size?: string;
      referenceImageUrl?: string;
      referenceImageUrls?: string[];
    };
  };
}

/** Agent 解析出的意图类型 */
export type AgentIntentType = 'generate' | 'regenerate' | 'switch_model' | 'img2img' | 'multi-compose' | 'finish' | 'unknown';

/** 工具执行结果状态 */
export type ExecutionStatus = 'running' | 'finished' | 'error';

/** 多轮执行结果 */
export interface MultiRoundResult {
  results: GenerateResult[];
  status: ExecutionStatus;
  message?: string;
}

/** Agent 解析出的意图 */
export interface AgentIntent {
  /** 意图类型 */
  type: AgentIntentType;
  /** 提取的 prompt */
  prompt?: string;
  /** 提取的尺寸 */
  size?: string;
  /** 要切换的模型 ID */
  targetModelId?: string;
  /** 参考图 URL（单个，用于图生图） */
  referenceImageUrl?: string;
  /** 多个参考图 URL（用于多图合成） */
  referenceImageUrls?: string[];
}
