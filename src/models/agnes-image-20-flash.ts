import type { ImageModelTool, GenerateParams, GenerateResult } from '../types';
import { agnesApiClient } from '../api/client';
import { getModelConfig } from '../config/models';

/**
 * agnes-image-2.0-flash 图像生成模型 Tool
 *
 * 支持文生图、图生图和多图合成。
 * 定价：$0.003/张
 */
class AgnesImage20FlashTool implements ImageModelTool {
  id = 'agnes-image-2.0-flash';
  name = 'Agnes Image 2.0 Flash';
  description = '支持文生图、图生图和多图合成，适合快速创意生产、图像优化和营销视觉设计，$0.003/张';
  supportedSizes = ['1024x1024', '1024x768', '768x1024', '512x512'];
  color = '#ec4899'; // 粉色标识

  async execute(params: GenerateParams): Promise<GenerateResult> {
    const { prompt, size, referenceImageUrl, referenceImageUrls } = params;
    const config = getModelConfig(this.id);
    if (!config) {
      throw new Error(`模型配置不存在: ${this.id}`);
    }

    // 判断使用哪种模式
    const hasSingleImage = referenceImageUrl && typeof referenceImageUrl === 'string';
    const hasMultipleImages = referenceImageUrls && referenceImageUrls.length > 0;

    // 构建请求体
    // 根据文档，image 应放在顶层或 extra_body 中，response_format 放在 extra_body 中
    const requestBody: Record<string, unknown> = {
      model: 'agnes-image-2.0-flash',
      prompt,
    };

    // 添加尺寸
    if (size) {
      requestBody.size = size;
    } else {
      requestBody.size = config.defaultSize;
    }

    // 文生图模式：不需要传 image
    if (!hasSingleImage && !hasMultipleImages) {
      requestBody.extra_body = {
        response_format: 'url',
      };
    }
    // 图生图模式：根据文档，image 应该放在 extra_body 中
    else if (hasSingleImage && !hasMultipleImages) {
      requestBody.extra_body = {
        image: [referenceImageUrl],
        response_format: 'url',
      };
    }
    // 多图合成模式：根据文档，image 应该放在 extra_body 中
    else if (hasMultipleImages) {
      requestBody.extra_body = {
        image: referenceImageUrls,
        response_format: 'url',
      };
    }
    // 如果同时有单个和多个，优先使用多个
    else if (hasSingleImage && hasMultipleImages) {
      requestBody.extra_body = {
        image: referenceImageUrls,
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

    // 确定使用的模式
    let mode = 'text-to-image';
    if (hasMultipleImages) {
      mode = 'multi-compose';
    } else if (hasSingleImage) {
      mode = 'image-to-image';
    }

    return {
      url: imageUrl,
      model: 'agnes-image-2.0-flash',
      metadata: {
        prompt,
        size: size || config.defaultSize,
        mode,
        referenceImageUrl: hasSingleImage ? referenceImageUrl : undefined,
        referenceImageUrls: hasMultipleImages ? referenceImageUrls : undefined,
      },
    };
  }
}

/** 创建并导出 Tool 实例 */
export const agnesImage20FlashTool = new AgnesImage20FlashTool();
