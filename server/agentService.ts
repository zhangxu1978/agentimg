/**
 * Agent 服务核心逻辑
 */

import { callLLM, type LLMMessage } from './llmClient';
import type { GenerateRequest, GenerateResponse } from './types';
import { getLLMBaseUrl, getDefaultLLMModel } from './config';
import { generateImage } from './imageGenerator';

/** 系统提示词 */
const SYSTEM_PROMPT = `你是一个智能图像生成助手。你有以下工具：

1. minimax_image_01: 支持文生图和图生图（人像参考）
   - 适用场景：默认推荐，中文理解出色，质量稳定，适合大多数场景
   - 支持尺寸：1024x1024(1:1)、1280x720(16:9)、1152x864(4:3)、1248x832(3:2)、832x1248(2:3)、864x1152(3:4)、720x1280(9:16)、1344x576(21:9)
   - 参数：prompt（必填）、size（可选，默认1024x1024）、referenceImageUrl（图生图时需要，人像参考）

2. agnes_image_2_0_flash: 支持文生图、图生图和多图合成
   - 适用场景：快速创意生产、图像优化、营销视觉设计、多图合成
   - 支持尺寸：1024x1024、1024x768、768x1024、512x512
   - 参数：prompt（必填）、size（可选，默认1024x1024）、referenceImageUrl（图生图时需要）、referenceImageUrls（多图合成时需要）

3. agnes_image_2_1_flash: 支持文生图和图生图
   - 适用场景：复杂视觉细节、丰富构图、高信息密度图像
   - 支持尺寸：1024x1024、1024x768、768x1024、512x512
   - 参数：prompt（必填）、size（可选，默认1024x1024）、referenceImageUrl（图生图时需要）

4. sensenova_u1_fast: 只支持文生图
   - 适用场景：快速文生图，支持中文 Prompt
   - 支持尺寸：1664x2496(2:3)、2496x1664(3:2)、1760x2368(3:4)、2368x1760(4:3)、1824x2272(4:5)、2272x1824(5:4)、2048x2048(1:1)、2752x1536(16:9)、1536x2752(9:16)、3072x1376(21:9)、1344x3136(9:21)
   - 参数：prompt（必填）、size（可选，默认2752x1536)


当用户描述图像生成需求时，你需要：
1. 分析用户意图（文生图、图生图、多图合成）
2. 选择最合适的工具
3. 提取必要的参数
4. 返回 JSON 格式的决策

返回格式示例：
{
  "tool": "minimax_image_01",
  "reason": "用户使用中文描述，默认推荐使用 minimax_image_01",
  "parameters": {
    "prompt": "一只可爱的柴犬在樱花树下",
    "size": "1024x1024"
  }
}

注意事项：
- 如果用户没有明确指定尺寸，使用默认尺寸
- 如果用户上传了参考图且是人像，优先使用 minimax_image_01
- 如果用户上传了参考图且是非人像或需要多图合成，使用 agnes_image_2_0_flash
- 如果用户描述中包含"合成"、"组合"、"融合"等关键词，使用 agnes_image_2_0_flash
- 如果用户描述中强调"细节丰富"、"复杂构图"，可以使用 agnes_image_2_1_flash
- 默认推荐使用 minimax_image_01，特别是中文 Prompt
- 如果用户只描述了图像内容，没有其他特殊要求，使用 minimax_image_01

【重要】你必须只返回一个纯 JSON 对象，不要添加任何其他文字、解释或 markdown 代码块！`;

/** Agent 决策 */
interface AgentDecision {
  tool: string;
  reason: string;
  parameters: {
    prompt: string;
    size?: string;
    referenceImageUrl?: string;
    referenceImageUrls?: string[];
  };
}

/**
 * 处理生成请求
 */
export async function handleGenerateRequest(
  request: GenerateRequest,
  config: {
    llmApiKey: string;
    llmProvider: string;
    agnesApiKey?: string;
    sensenovaApiKey?: string;
  }
): Promise<GenerateResponse> {
  try {
    // 构建用户消息
    let userContent = request.prompt;
    if (request.referenceImageUrls && request.referenceImageUrls.length > 0) {
      userContent += `\n\n用户上传了 ${request.referenceImageUrls.length} 张参考图（URLs: ${request.referenceImageUrls.join(', ')}），请将这些参考图合成为一张新图。`;
    } else if (request.referenceImageUrl) {
      userContent += `\n\n用户上传了一张参考图（URL: ${request.referenceImageUrl}），请根据这张参考图生成新图。`;
    }

    // 获取 LLM 配置
    const baseUrl = getLLMBaseUrl(request.llmProvider || config.llmProvider);
    const model = request.llmProvider ? getDefaultLLMModel(request.llmProvider) : getDefaultLLMModel(config.llmProvider);

    // 调用 LLM
    const messages: LLMMessage[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: userContent },
    ];

    console.log('🤖 Agent 正在分析需求...');
    const llmResponse = await callLLM(config.llmApiKey, baseUrl, model, messages);

    console.log('📝 LLM 响应:', llmResponse);

    // 解析决策
    const decision = parseDecision(llmResponse);
    console.log('✅ Agent 决策:', decision);

    // 如果请求中指定了模型，优先使用指定的模型
    if (request.model) {
      decision.tool = modelIdToToolName(request.model);
    }

    // 调用图像生成
    console.log('🎨 正在生成图像...');
    const imageResult = await generateImage(decision, {
      minimaxApiKey: config.minimaxApiKey,
      agnesApiKey: config.agnesApiKey,
      sensenovaApiKey: config.sensenovaApiKey,
    });

    console.log('✅ 图像生成成功:', imageResult.url);

    return {
      success: true,
      data: {
        imageUrl: imageResult.url,
        model: decision.tool,
        reason: decision.reason,
        prompt: decision.parameters.prompt,
        size: decision.parameters.size || '1024x1024',
      },
    };
  } catch (error) {
    console.error('❌ 生成失败:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : '未知错误',
    };
  }
}

/**
 * 解析 LLM 响应
 */
function parseDecision(content: string): AgentDecision {
  // 尝试提取 JSON
  let jsonContent = content;

  // 移除 markdown 代码块
  const codeBlockMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlockMatch) {
    jsonContent = codeBlockMatch[1].trim();
  }

  // 提取 JSON 对象
  const jsonMatch = jsonContent.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    jsonContent = jsonMatch[0];
  }

  try {
    const decision = JSON.parse(jsonContent);

    if (!decision.tool) {
      throw new Error('决策缺少 tool 字段');
    }
    if (!decision.parameters || !decision.parameters.prompt) {
      throw new Error('决策缺少 parameters.prompt 字段');
    }

    // 验证工具名称
    const validTools = ['minimax_image_01', 'agnes_image_2_0_flash', 'agnes_image_2_1_flash', 'sensenova_u1_fast'];
    if (!validTools.includes(decision.tool)) {
      // 尝试模糊匹配
      const toolMapping: Record<string, string> = {
        'minimax_image_01': 'minimax_image_01',
        'minimax-image-01': 'minimax_image_01',
        'minimax_image01': 'minimax_image_01',
        'minimax-image01': 'minimax_image_01',
        'agnes_image_20_flash': 'agnes_image_2_0_flash',
        'agnes_image_21_flash': 'agnes_image_2_1_flash',
        'agnes-image-2.0-flash': 'agnes_image_2_0_flash',
        'agnes-image-2.1-flash': 'agnes_image_2_1_flash',
        'sensenova-u1-fast': 'sensenova_u1_fast',
      };

      const mappedTool = toolMapping[decision.tool];
      if (mappedTool) {
        decision.tool = mappedTool;
      } else {
        throw new Error(`无效的工具名称: ${decision.tool}`);
      }
    }

    // 设置默认尺寸
    const defaultSizes: Record<string, string> = {
      'minimax_image_01': '1024x1024',
      'agnes_image_2_0_flash': '1024x1024',
      'agnes_image_2_1_flash': '1024x1024',
      'sensenova_u1_fast': '2752x1536',
    };
    decision.parameters.size = decision.parameters.size || defaultSizes[decision.tool] || '1024x1024';

    return decision;
  } catch (error) {
    throw new Error(`无法解析 LLM 响应: ${error instanceof Error ? error.message : '未知错误'}\n\n原始内容: ${content.substring(0, 500)}`);
  }
}

/**
 * 模型 ID 转换为工具名称
 */
function modelIdToToolName(modelId: string): string {
  const mapping: Record<string, string> = {
    'minimax-image-01': 'minimax_image_01',
    'agnes-image-2.0-flash': 'agnes_image_2_0_flash',
    'agnes-image-2.1-flash': 'agnes_image_2_1_flash',
    'sensenova-u1-fast': 'sensenova_u1_fast',
  };
  return mapping[modelId] || modelId;
}
