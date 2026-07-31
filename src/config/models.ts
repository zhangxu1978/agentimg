/**
 * 图像生成模型配置文件
 *
 * 统一管理所有模型的配置信息，包括 API endpoint、支持的功能、尺寸等
 */

/** 模型支持的功能类型 */
export type ModelFeature = 'text-to-image' | 'image-to-image' | 'multi-image-compose';

/** 模型配置接口 */
export interface ModelConfig {
  /** 模型唯一标识 */
  id: string;
  /** 模型展示名称 */
  name: string;
  /** 模型描述 */
  description: string;
  /** 服务商名称 */
  provider: string;
  /** API endpoint（相对路径，通过代理转发） */
  apiEndpoint: string;
  /** API Key 环境变量名 */
  apiKeyEnvKey: string;
  /** API Key localStorage 键名 */
  apiKeyStorageKey: string;
  /** 支持的功能列表 */
  supportedFeatures: ModelFeature[];
  /** 支持的尺寸列表 */
  supportedSizes: string[];
  /** 默认尺寸 */
  defaultSize: string;
  /** 模型图标颜色（用于 UI 显示） */
  color: string;
  /** 定价信息 */
  pricing: string;
}

/** 所有模型配置 */
export const MODEL_CONFIGS: ModelConfig[] = [
  {
    id: 'minimax-image-01',
    name: 'MiniMax Image 01',
    description: '支持文生图和图生图（人像参考），质量稳定，中文理解出色，默认推荐使用',
    provider: 'MiniMax',
    apiEndpoint: '/api/minimax',
    apiKeyEnvKey: 'VITE_MINIMAX_API_KEY',
    apiKeyStorageKey: 'minimax_api_key',
    supportedFeatures: ['text-to-image', 'image-to-image'],
    supportedSizes: [
      '1024x1024',
      '1280x720',
      '1152x864',
      '1248x832',
      '832x1248',
      '864x1152',
      '720x1280',
      '1344x576',
    ],
    defaultSize: '1024x1024',
    color: '#f97316',
    pricing: '按实际计费',
  },
  {
    id: 'agnes-image-2.0-flash',
    name: 'Agnes Image 2.0 Flash',
    description: '支持文生图、图生图和多图合成，适合快速创意生产、图像优化和营销视觉设计',
    provider: 'Sapiens AI',
    apiEndpoint: '/api/agnes',
    apiKeyEnvKey: 'VITE_AGNES_API_KEY',
    apiKeyStorageKey: 'agnes_api_key',
    supportedFeatures: ['text-to-image', 'image-to-image', 'multi-image-compose'],
    supportedSizes: ['1024x1024', '1024x768', '768x1024', '512x512'],
    defaultSize: '1024x1024',
    color: '#ec4899', // 粉色
    pricing: '$0.003/张',
  },
  {
    id: 'agnes-image-2.1-flash',
    name: 'Agnes Image 2.1 Flash',
    description: '支持文生图和图生图，优化了高信息密度图像生成，适合复杂视觉细节和丰富构图',
    provider: 'Sapiens AI',
    apiEndpoint: '/api/agnes',
    apiKeyEnvKey: 'VITE_AGNES_API_KEY',
    apiKeyStorageKey: 'agnes_api_key',
    supportedFeatures: ['text-to-image', 'image-to-image'],
    supportedSizes: ['1024x1024', '1024x768', '768x1024', '512x512'],
    defaultSize: '1024x1024',
    color: '#7c3aed', // 紫色
    pricing: '$0.003/张',
  },
  {
    id: 'sensenova-u1-fast',
    name: 'SenseNova U1 Fast',
    description: '快速文生图模型，支持中文 Prompt，适合生成高质量图片',
    provider: 'SenseNova',
    apiEndpoint: '/api/sensenova',
    apiKeyEnvKey: 'VITE_SENSENOVA_API_KEY',
    apiKeyStorageKey: 'sensenova_api_key',
    supportedFeatures: ['text-to-image'],
    supportedSizes: [
      '1664x2496', // 2:3
      '2496x1664', // 3:2
      '1760x2368', // 3:4
      '2368x1760', // 4:3
      '1824x2272', // 4:5
      '2272x1824', // 5:4
      '2048x2048', // 1:1
      '2752x1536', // 16:9
      '1536x2752', // 9:16
      '3072x1376', // 21:9
      '1344x3136', // 9:21
    ],
    defaultSize: '2752x1536', // 16:9
    color: '#3b82f6', // 蓝色
    pricing: '按实际计费',
  },

];

/** 根据模型 ID 获取配置 */
export function getModelConfig(modelId: string): ModelConfig | undefined {
  return MODEL_CONFIGS.find((config) => config.id === modelId);
}

/** 获取所有模型配置 */
export function getAllModelConfigs(): ModelConfig[] {
  return MODEL_CONFIGS;
}

/** 检查模型是否支持指定功能 */
export function hasFeature(modelId: string, feature: ModelFeature): boolean {
  const config = getModelConfig(modelId);
  return config?.supportedFeatures.includes(feature) ?? false;
}