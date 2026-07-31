import type { ImageModelTool, GenerateParams, GenerateResult } from '../types';
import { minimaxApiClient } from '../api/client';
import { getModelConfig } from '../config/models';

const SIZE_TO_ASPECT_RATIO: Record<string, string> = {
  '1024x1024': '1:1',
  '1280x720': '16:9',
  '1152x864': '4:3',
  '1248x832': '3:2',
  '832x1248': '2:3',
  '864x1152': '3:4',
  '720x1280': '9:16',
  '1344x576': '21:9',
};

class MiniMaxImage01Tool implements ImageModelTool {
  id = 'minimax-image-01';
  name = 'MiniMax Image 01';
  description = '支持文生图和图生图（人像参考），质量稳定，适合中文 Prompt，默认推荐使用';
  supportedSizes = [
    '1024x1024',
    '1280x720',
    '1152x864',
    '1248x832',
    '832x1248',
    '864x1152',
    '720x1280',
    '1344x576',
  ];
  color = '#f97316';

  async execute(params: GenerateParams): Promise<GenerateResult> {
    const { prompt, size, referenceImageUrl } = params;
    const config = getModelConfig(this.id);
    if (!config) {
      throw new Error(`模型配置不存在: ${this.id}`);
    }

    const isImg2Img = referenceImageUrl && typeof referenceImageUrl === 'string';

    const requestBody: Record<string, unknown> = {
      model: 'image-01',
      prompt,
      response_format: 'url',
      n: 1,
    };

    const targetSize = size || config.defaultSize;
    const aspectRatio = SIZE_TO_ASPECT_RATIO[targetSize] || '1:1';
    requestBody.aspect_ratio = aspectRatio;

    if (isImg2Img) {
      requestBody.subject_reference = [
        {
          type: 'character',
          image_file: referenceImageUrl,
        },
      ];
    }

    const data = await minimaxApiClient.post<
      Record<string, unknown>,
      { data: { image_urls: string[] }; base_resp: { status_code: number; status_msg: string } }
    >('/v1/image_generation', requestBody);

    const imageUrl = data.data?.image_urls?.[0];
    if (!imageUrl) {
      throw new Error('API 返回数据中没有图片 URL');
    }

    return {
      url: imageUrl,
      model: 'minimax-image-01',
      metadata: {
        prompt,
        size: targetSize,
        aspect_ratio: aspectRatio,
        mode: isImg2Img ? 'image-to-image' : 'text-to-image',
        referenceImageUrl: isImg2Img ? referenceImageUrl : undefined,
      },
    };
  }
}

export const minimaxImage01Tool = new MiniMaxImage01Tool();
