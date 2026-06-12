import type { ImageModelTool, GenerateParams, GenerateResult } from '../types';
import { agnesApiClient } from '../api/client';
import { getModelConfig } from '../config/models';

/**
 * agnes-image-2.1-flash 图像生成模型 Tool
 *
 * 支持文生图和图生图，优化了高信息密度图像生成。
 * 定价：$0.003/张
 */
class AgnesImage21FlashTool implements ImageModelTool {
  id = 'agnes-image-2.1-flash';
  name = 'Agnes Image 2.1 Flash';
  description = '支持文生图和图生图，优化了高信息密度图像生成，适合复杂视觉细节和丰富构图，$0.003/张';
  supportedSizes = ['1024x1024', '1024x768', '768x1024', '512x512'];
  color = '#7c3aed'; // 紫色标识

  async execute(params: GenerateParams): Promise<GenerateResult> {
    const { prompt, size, referenceImageUrl } = params;
    const config = getModelConfig(this.id);
    if (!config) {
      throw new Error(`模型配置不存在: ${this.id}`);
    }

    // 判断是否为图生图模式
    const isImg2Img = referenceImageUrl && typeof referenceImageUrl === 'string';

    // 构建请求体
    const requestBody: Record<string, unknown> = {
      model: 'agnes-image-2.1-flash',
      prompt,
    };

    // 添加尺寸
    if (size) {
      requestBody.size = size;
    } else {
      requestBody.size = config.defaultSize;
    }

    // 文生图模式
    if (!isImg2Img) {
      requestBody.extra_body = {
        response_format: 'url',
      };
    }
    // 图生图模式：根据文档，image 应该放在 extra_body 中
    else {
      requestBody.extra_body = {
        image: [referenceImageUrl],
        response_format: 'url',
      };
    }

    const data = await agnesApiClient.post<
      Record<string, unknown>,
      { data: Array<{ url: string }> }
    >('/v1/images/generations', requestBody);

    const imageUrl = data.data?.[0]?.url;
    if (!imageUrl) {
      throw new Error('API 返回数据中没有图片 URL');
    }

    return {
      url: imageUrl,
      model: 'agnes-image-2.1-flash',
      metadata: {
        prompt,
        size: size || config.defaultSize,
        mode: isImg2Img ? 'image-to-image' : 'text-to-image',
        referenceImageUrl: isImg2Img ? referenceImageUrl : undefined,
      },
    };
  }
}

/** 创建并导出 Tool 实例 */
export const agnesImage21FlashTool = new AgnesImage21FlashTool();
