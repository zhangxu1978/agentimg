/**
 * 图像生成器
 *
 * 整合三个生图模型的调用逻辑
 */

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

interface GenerateResult {
  url: string;
}

/**
 * 生成图像
 */
export async function generateImage(
  decision: AgentDecision,
  config: {
    agnesApiKey?: string;
    sensenovaApiKey?: string;
  }
): Promise<GenerateResult> {
  const { tool, parameters } = decision;

  switch (tool) {
    case 'agnes_image_2_0_flash':
      return generateAgnesImage20(parameters, config.agnesApiKey);
    case 'agnes_image_2_1_flash':
      return generateAgnesImage21(parameters, config.agnesApiKey);
    case 'sensenova_u1_fast':
      return generateSensenovaImage(parameters, config.sensenovaApiKey);
    case 'pollinations':
      return generatePollinationsImage(parameters);
    default:
      throw new Error(`不支持的工具: ${tool}`);
  }
}

/**
 * Agnes Image 2.0 Flash 图像生成
 */
async function generateAgnesImage20(
  params: AgentDecision['parameters'],
  apiKey?: string
): Promise<GenerateResult> {
  if (!apiKey) {
    throw new Error('Agnes API Key 未设置');
  }

  const baseUrl = 'https://apihub.agnes-ai.com';

  // 构建请求体
  const requestBody: any = {
    model: 'agnes-image-2.0-flash',
    prompt: params.prompt,
    size: params.size || '1024x1024',
  };

  // 处理图生图和多图合成
  if (params.referenceImageUrls && params.referenceImageUrls.length > 0) {
    // 多图合成
    requestBody.extra_body = {
      image: params.referenceImageUrls,
      response_format: 'url',
    };
  } else if (params.referenceImageUrl) {
    // 图生图
    requestBody.extra_body = {
      image: [params.referenceImageUrl],
      response_format: 'url',
    };
  } else {
    // 文生图
    requestBody.extra_body = {
      response_format: 'url',
    };
  }

  const response = await fetch(`${baseUrl}/v1/images/generations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(`Agnes 2.0 API 请求失败 (${response.status}): ${errorData?.error?.message || response.statusText}`);
  }

  const data = await response.json();
  const imageUrl = data.data?.[0]?.url;

  if (!imageUrl) {
    throw new Error('Agnes 2.0 返回的图像 URL 为空');
  }

  return { url: imageUrl };
}

/**
 * Agnes Image 2.1 Flash 图像生成
 */
async function generateAgnesImage21(
  params: AgentDecision['parameters'],
  apiKey?: string
): Promise<GenerateResult> {
  if (!apiKey) {
    throw new Error('Agnes API Key 未设置');
  }

  const baseUrl = 'https://apihub.agnes-ai.com';

  // 构建请求体
  const requestBody: any = {
    model: 'agnes-image-2.1-flash',
    prompt: params.prompt,
    size: params.size || '1024x1024',
  };

  // 处理图生图
  if (params.referenceImageUrl) {
    requestBody.extra_body = {
      image: [params.referenceImageUrl],
      response_format: 'url',
    };
  } else {
    // 文生图
    requestBody.extra_body = {
      response_format: 'url',
    };
  }

  const response = await fetch(`${baseUrl}/v1/images/generations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(`Agnes 2.1 API 请求失败 (${response.status}): ${errorData?.error?.message || response.statusText}`);
  }

  const data = await response.json();
  const imageUrl = data.data?.[0]?.url;

  if (!imageUrl) {
    throw new Error('Agnes 2.1 返回的图像 URL 为空');
  }

  return { url: imageUrl };
}

/**
 * Pollinations 图像生成（只支持文生图，无需API Key）
 */
async function generatePollinationsImage(
  params: AgentDecision['parameters']
): Promise<GenerateResult> {
  if (params.referenceImageUrl || params.referenceImageUrls) {
    throw new Error('Pollinations 不支持图生图或多图合成');
  }

  const baseUrl = 'https://image.pollinations.ai';
  
  // 解析尺寸
  const size = params.size || '512x512';
  const [width, height] = size.split('x').map(Number);

  // 构建URL
  const encodedPrompt = encodeURIComponent(params.prompt);
  const url = `${baseUrl}/prompt/${encodedPrompt}?width=${width}&height=${height}&model=turbo`;

  return { url };
}

/**
 * SenseNova U1 Fast 图像生成（只支持文生图）
 */
async function generateSensenovaImage(
  params: AgentDecision['parameters'],
  apiKey?: string
): Promise<GenerateResult> {
  if (!apiKey) {
    throw new Error('SenseNova API Key 未设置');
  }

  // SenseNova 不支持图生图
  if (params.referenceImageUrl || params.referenceImageUrls) {
    throw new Error('SenseNova U1 Fast 不支持图生图或多图合成');
  }

  const baseUrl = 'https://token.sensenova.cn';

  const response = await fetch(`${baseUrl}/v1/images/generations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'sensenova-u1-fast',
      prompt: params.prompt,
      size: params.size || '2752x1536',
      n: 1,
    }),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(`SenseNova API 请求失败 (${response.status}): ${errorData?.error?.message || response.statusText}`);
  }

  const data = await response.json();
  const imageUrl = data.data?.[0]?.url;

  if (!imageUrl) {
    throw new Error('SenseNova 返回的图像 URL 为空');
  }

  return { url: imageUrl };
}
