import type { ImageModelTool, GenerateParams, GenerateResult } from '../types';
import { sensenovaApiClient } from '../api/client';
import { getModelConfig } from '../config/models';

/**
 * sensenova-u1-fast 图像生成模型 Tool
 *
 * 只支持文生图，使用独立的 API endpoint。
 * 支持中文 Prompt，适合生成高质量图片。
 */
class SenseNovaU1FastTool implements ImageModelTool {
  id = 'sensenova-u1-fast';
  name = 'SenseNova U1 Fast';
  description = '快速文生图模型，支持中文 Prompt，适合生成高质量图片';
  supportedSizes = [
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
  ];
  color = '#3b82f6'; // 蓝色标识

  async execute(params: GenerateParams): Promise<GenerateResult> {
    const { prompt, size } = params;
    const config = getModelConfig(this.id);
    if (!config) {
      throw new Error(`模型配置不存在: ${this.id}`);
    }

    // 构建请求体
    const requestBody: Record<string, unknown> = {
      model: 'sensenova-u1-fast',
      prompt,
      n: 1, // 生成图片数量，固定为 1
    };

    // 添加尺寸
    if (size) {
      requestBody.size = size;
    } else {
      requestBody.size = config.defaultSize;
    }

    const data = await sensenovaApiClient.post<
      Record<string, unknown>,
      { data: Array<{ url: string }> }
    >('/v1/images/generations', requestBody);

    const imageUrl = data.data?.[0]?.url;
    if (!imageUrl) {
      throw new Error('API 返回数据中没有图片 URL');
    }

    return {
      url: imageUrl,
      model: 'sensenova-u1-fast',
      metadata: {
        prompt,
        size: size || config.defaultSize,
        mode: 'text-to-image',
      },
    };
  }
}

/** 创建并导出 Tool 实例 */
export const senseNovaU1FastTool = new SenseNovaU1FastTool();