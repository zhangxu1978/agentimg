/**
 * JSON 解析器
 *
 * 解析 LLM 返回的结构化决策（JSON 格式）
 */

/** Agent 决策结构 */
export interface AgentDecision {
  /** 选择的工具名称 */
  tool: string;
  /** 选择原因 */
  reason: string;
  /** 工具参数 */
  parameters: {
    /** 图像描述 */
    prompt?: string;
    /** 图像尺寸（可选） */
    size?: string;
    /** 参考图 URL（图生图时需要） */
    referenceImageUrl?: string;
    /** 多个参考图 URL（多图合成时需要） */
    referenceImageUrls?: string[];
  };
}

/** 判断是否为结束决策 */
export function isFinishDecision(decision: AgentDecision): boolean {
  return decision.tool === 'finish';
}

/**
 * 提取 JSON 内容
 * 处理 markdown 代码块和普通文本
 *
 * @param content LLM 返回的内容
 * @returns 提取的 JSON 字符串
 */
function extractJSON(content: string): string | null {
  // 移除 markdown 代码块
  let cleaned = content;

  // 移除 ```json 或 ``` 包裹的内容
  const codeBlockMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlockMatch) {
    cleaned = codeBlockMatch[1].trim();
  }

  // 尝试提取 JSON 对象
  const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    return jsonMatch[0];
  }

  // 如果没有找到 JSON，返回原始内容
  return cleaned.trim();
}

/**
 * 解析 LLM 返回的 JSON
 *
 * @param content LLM 返回的内容
 * @returns Agent 决策
 */
export function parseAgentDecision(content: string): AgentDecision {
  // 提取 JSON 内容
  const jsonContent = extractJSON(content);

  if (!jsonContent) {
    console.error('LLM 返回内容：', content);
    throw new Error(`LLM 没有返回有效的 JSON 格式。原始内容：${content.substring(0, 200)}`);
  }

  // 解析 JSON
  try {
    const decision: AgentDecision = JSON.parse(jsonContent);

    // 验证必要字段
    if (!decision.tool) {
      console.error('LLM 返回内容：', content);
      console.error('解析结果：', decision);
      throw new Error(`决策缺少 tool 字段。解析结果：${JSON.stringify(decision)}`);
    }

    // 如果是结束决策，直接返回
    if (decision.tool === 'finish') {
      return decision;
    }

    if (!decision.parameters || !decision.parameters.prompt) {
      console.error('LLM 返回内容：', content);
      console.error('解析结果：', decision);
      throw new Error(`决策缺少 parameters.prompt 字段。解析结果：${JSON.stringify(decision)}`);
    }

    // 验证工具名称
    const validTools = ['agnes_image_2_0_flash', 'agnes_image_2_1_flash', 'sensenova_u1_fast', 'finish'];
    if (!validTools.includes(decision.tool)) {
      // 尝试模糊匹配
      const toolMapping: Record<string, string> = {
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
        console.error('LLM 返回内容：', content);
        console.error('解析结果：', decision);
        throw new Error(`无效的工具名称: ${decision.tool}。有效工具：${validTools.join(', ')}`);
      }
    }

    // 确保 parameters 有默认值
    if (!decision.parameters.size) {
      // 根据工具设置默认尺寸
      const defaultSizes: Record<string, string> = {
        'agnes_image_2_0_flash': '1024x1024',
        'agnes_image_2_1_flash': '1024x1024',
        'sensenova_u1_fast': '2752x1536',
      };
      decision.parameters.size = defaultSizes[decision.tool] || '1024x1024';
    }

    return decision;
  } catch (error) {
    if (error instanceof Error && error.message.includes('LLM')) {
      throw error;
    }
    console.error('JSON 解析失败：', error);
    console.error('LLM 返回内容：', content);
    throw new Error(`无法解析 LLM 返回的 JSON: ${error instanceof Error ? error.message : '未知错误'}\n\n原始内容：${content.substring(0, 500)}`);
  }
}

/**
 * 验证决策参数
 *
 * @param decision Agent 决策
 * @param referenceImageUrls 用户上传的参考图 URL
 * @param generatedImageUrls 工具生成的图片 URL（多轮对话中使用）
 */
export function validateDecision(decision: AgentDecision, referenceImageUrls?: string[], generatedImageUrls?: string[]): void {
  const { tool, parameters } = decision;

  // 合并用户上传的参考图和工具生成的图片
  const allValidUrls = [
    ...(referenceImageUrls || []),
    ...(generatedImageUrls || []),
  ];

  // 如果用户上传了参考图，必须在决策中使用
  if (referenceImageUrls && referenceImageUrls.length > 0) {
    // 检查是否使用了不支持图生图的模型
    if (tool === 'sensenova_u1_fast') {
      throw new Error('sensenova_u1_fast 不支持图生图或多图合成，请选择其他模型');
    }

    // 检查是否是支持图生图的模型但没有使用参考图参数
    if ((tool === 'agnes_image_2_0_flash' || tool === 'agnes_image_2_1_flash') && 
        !parameters.referenceImageUrl && !parameters.referenceImageUrls) {
      throw new Error('用户上传了参考图，但决策中没有包含参考图参数，请在参数中添加 referenceImageUrl 或 referenceImageUrls');
    }
  }

  // 检查工具是否需要参考图
  if (tool === 'agnes_image_2_0_flash' || tool === 'agnes_image_2_1_flash') {
    // 如果参数中有 referenceImageUrl，检查是否在有效URL列表中
    if (parameters.referenceImageUrl && !allValidUrls.includes(parameters.referenceImageUrl)) {
      throw new Error('参数中的 referenceImageUrl 不在用户上传的参考图或工具生成的图片中');
    }
    // 如果参数中有 referenceImageUrls，检查每个URL是否在有效URL列表中
    if (parameters.referenceImageUrls) {
      for (const url of parameters.referenceImageUrls) {
        if (!allValidUrls.includes(url)) {
          throw new Error('参数中的 referenceImageUrls 不在用户上传的参考图或工具生成的图片中');
        }
      }
    }
  }

  // sensenova_u1_fast 不支持图生图，不应该有 referenceImageUrl
  if (tool === 'sensenova_u1_fast' && (parameters.referenceImageUrl || parameters.referenceImageUrls)) {
    throw new Error('sensenova_u1_fast 不支持图生图或多图合成');
  }
}
