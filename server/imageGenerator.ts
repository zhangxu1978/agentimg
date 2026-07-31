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

/**
 * 生成图像
 */
export async function generateImage(
  decision: AgentDecision,
  config: {
    agnesApiKey?: string;
    sensenovaApiKey?: string;
    minimaxApiKey?: string;
  }
): Promise<GenerateResult> {
  const { tool, parameters } = decision;

  switch (tool) {
    case 'minimax_image_01':
      return generateMinimaxImage(parameters, config.minimaxApiKey);
    case 'agnes_image_2_0_flash':
      return generateAgnesImage20(parameters, config.agnesApiKey);
    case 'agnes_image_2_1_flash':
      return generateAgnesImage21(parameters, config.agnesApiKey);
    case 'sensenova_u1_fast':
      return generateSensenovaImage(parameters, config.sensenovaApiKey);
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

/**
 * MiniMax Image 01 图像生成（支持文生图和图生图）
 */
async function generateMinimaxImage(
  params: AgentDecision['parameters'],
  apiKey?: string
): Promise<GenerateResult> {
  if (!apiKey) {
    throw new Error('MiniMax API Key 未设置');
  }

  const baseUrl = 'https://api.minimaxi.com';
  const size = params.size || '1024x1024';
  const aspectRatio = SIZE_TO_ASPECT_RATIO[size] || '1:1';

  const requestBody: any = {
    model: 'image-01',
    prompt: params.prompt,
    aspect_ratio: aspectRatio,
    response_format: 'url',
    n: 1,
  };

  if (params.referenceImageUrl) {
    requestBody.subject_reference = [
      {
        type: 'character',
        image_file: params.referenceImageUrl,
      },
    ];
  }

  const response = await fetch(`${baseUrl}/v1/image_generation`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(`MiniMax API 请求失败 (${response.status}): ${errorData?.base_resp?.status_msg || errorData?.message || response.statusText}`);
  }

  const data = await response.json();
  const imageUrl = data.data?.image_urls?.[0];

  if (!imageUrl) {
    throw new Error('MiniMax 返回的图像 URL 为空');
  }

  return { url: imageUrl };
}
