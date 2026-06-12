import type { AgentIntent, AgentIntentType } from '../types';

/**
 * Agent 意图解析 — 基于规则和关键词匹配
 *
 * 意图类型：
 * - generate: 用户想要生成图片
 * - regenerate: 用户想要重新生成
 * - switch_model: 用户想要切换模型
 * - img2img: 用户想要基于参考图生成图片
 * - unknown: 无法识别意图，默认当作 prompt
 */

/** 生成意图关键词 */
const GENERATE_KEYWORDS = ['生成', '画', '创建', '制作', '帮我', '来一张', '来个', 'draw', 'generate', 'create', 'make'];

/** 图片相关关键词 */
const IMAGE_KEYWORDS = ['图', '画', '图片', '图像', 'image', 'picture', 'pic', 'photo', 'illustration'];

/** 重新生成关键词 */
const REGENERATE_KEYWORDS = ['重新生成', '再来一次', '换一个', '再试一次', '重新来', '再画', 'regenerate', 'retry', 'again', 'redo'];

/** 切换模型关键词 */
const SWITCH_MODEL_KEYWORDS = ['换模型', '用.*模型', '切换模型', 'switch model', 'use model'];

/** 图生图关键词 */
const IMG2IMG_KEYWORDS = ['图生图', '参考图', '基于.*图', '参照', '参考', '改成', '变换风格', '风格转换', 'img2img', 'image to image'];

/** 多图合成关键词 */
const MULTI_COMPOSE_KEYWORDS = ['合成', '组合', '融合', '合并', '拼接', 'combine', 'merge', 'compose', 'blend', 'mix'];

/** 尺寸关键词映射 */
const SIZE_PATTERNS: Array<{ pattern: RegExp; size: string }> = [
  { pattern: /1:1|正方|square/i, size: '1024x1024' },
  { pattern: /16:9|横屏|宽屏|landscape|wide/i, size: '1024x768' },
  { pattern: /9:16|竖屏|竖版|portrait|tall/i, size: '768x1024' },
  { pattern: /4:3|四比三/i, size: '1024x768' },
  { pattern: /小图|small|mini/i, size: '512x512' },
];

/**
 * 解析用户输入，提取意图和参数
 */
export function parseIntent(input: string, currentModelId: string, referenceImageUrls?: string[]): AgentIntent {
  const trimmed = input.trim();
  if (!trimmed) {
    return { type: 'unknown' };
  }

  // 0. 如果有多个参考图，识别为多图合成意图
  if (referenceImageUrls && referenceImageUrls.length > 1) {
    // 检查重新生成意图
    if (matchesAny(trimmed, REGENERATE_KEYWORDS)) {
      return {
        type: 'regenerate',
        size: extractSize(trimmed),
        referenceImageUrls,
      };
    }

    // 检查切换模型意图
    const switchMatch = matchSwitchModel(trimmed);
    if (switchMatch) {
      return {
        type: 'switch_model',
        targetModelId: switchMatch,
        prompt: extractPromptFromSwitch(trimmed),
        referenceImageUrls,
      };
    }

    // 多图合成意图
    if (isGenerateIntent(trimmed) || matchesAny(trimmed, MULTI_COMPOSE_KEYWORDS)) {
      return {
        type: 'multi-compose',
        prompt: extractPrompt(trimmed),
        size: extractSize(trimmed),
        referenceImageUrls,
      };
    }

    // 默认：整个输入作为多图合成的 prompt
    return {
      type: 'multi-compose',
      prompt: trimmed,
      size: extractSize(trimmed),
      referenceImageUrls,
    };
  }

  // 1. 如果有单个参考图，任何生成请求都走 img2img
  if (referenceImageUrls && referenceImageUrls.length === 1) {
    const referenceImageUrl = referenceImageUrls[0];

    // 检查重新生成意图
    if (matchesAny(trimmed, REGENERATE_KEYWORDS)) {
      return {
        type: 'regenerate',
        size: extractSize(trimmed),
        referenceImageUrl,
      };
    }

    // 检查切换模型意图
    const switchMatch = matchSwitchModel(trimmed);
    if (switchMatch) {
      return {
        type: 'switch_model',
        targetModelId: switchMatch,
        prompt: extractPromptFromSwitch(trimmed),
        referenceImageUrl,
      };
    }

    // 有参考图时，所有生成意图都是 img2img
    if (isGenerateIntent(trimmed)) {
      return {
        type: 'img2img',
        prompt: extractPrompt(trimmed),
        size: extractSize(trimmed),
        referenceImageUrl,
      };
    }

    // 默认：整个输入作为 img2img 的 prompt
    return {
      type: 'img2img',
      prompt: trimmed,
      size: extractSize(trimmed),
      referenceImageUrl,
    };
  }

  // 2. 检查多图合成关键词（无参考图时仍可识别意图）
  if (matchesAny(trimmed, MULTI_COMPOSE_KEYWORDS)) {
    return {
      type: 'multi-compose',
      prompt: extractPrompt(trimmed),
      size: extractSize(trimmed),
    };
  }

  // 3. 检查图生图关键词（无参考图时仍可识别意图）
  if (matchesAny(trimmed, IMG2IMG_KEYWORDS)) {
    return {
      type: 'img2img',
      prompt: extractPrompt(trimmed),
      size: extractSize(trimmed),
    };
  }

  // 4. 检查重新生成意图
  if (matchesAny(trimmed, REGENERATE_KEYWORDS)) {
    return {
      type: 'regenerate',
      size: extractSize(trimmed),
    };
  }

  // 5. 检查切换模型意图
  const switchMatch = matchSwitchModel(trimmed);
  if (switchMatch) {
    return {
      type: 'switch_model',
      targetModelId: switchMatch,
      prompt: extractPromptFromSwitch(trimmed),
    };
  }

  // 6. 检查生成意图
  if (isGenerateIntent(trimmed)) {
    return {
      type: 'generate',
      prompt: extractPrompt(trimmed),
      size: extractSize(trimmed),
    };
  }

  // 7. 默认：把整个输入作为 prompt
  return {
    type: 'generate',
    prompt: trimmed,
    size: extractSize(trimmed),
  };
}

/** 判断是否为生成意图 */
function isGenerateIntent(input: string): boolean {
  const hasGenerateKeyword = GENERATE_KEYWORDS.some((kw) => input.includes(kw));
  const hasImageKeyword = IMAGE_KEYWORDS.some((kw) => input.includes(kw));
  return hasGenerateKeyword || hasImageKeyword;
}

/** 检查是否匹配任一关键词 */
function matchesAny(input: string, keywords: string[]): boolean {
  return keywords.some((kw) => {
    try {
      return new RegExp(kw, 'i').test(input);
    } catch {
      return input.includes(kw);
    }
  });
}

/** 从输入中提取 prompt — 移除命令性前缀 */
function extractPrompt(input: string): string {
  // 移除常见的命令前缀
  let prompt = input;
  const prefixes = [
    /帮我生成(?:一[张个])?/u,
    /帮我画(?:一[张个])?/u,
    /帮我创建(?:一[张个])?/u,
    /帮我制作(?:一[张个])?/u,
    /来(?:一[张个])?/u,
    /生成(?:一[张个])?/u,
    /画(?:一[张个])?/u,
    /创建(?:一[张个])?/u,
    /制作(?:一[张个])?/u,
    /draw\s+(?:me\s+)?(?:a\s+)?/i,
    /generate\s+(?:me\s+)?(?:a\s+)?/i,
    /create\s+(?:me\s+)?(?:a\s+)?/i,
    /make\s+(me\s+)?(?:a\s+)?/i,
  ];

  for (const prefix of prefixes) {
    prompt = prompt.replace(prefix, '').trim();
  }

  return prompt || input;
}

/** 从输入中提取尺寸 */
function extractSize(input: string): string | undefined {
  for (const { pattern, size } of SIZE_PATTERNS) {
    if (pattern.test(input)) {
      return size;
    }
  }
  return undefined;
}

/** 匹配切换模型意图，返回目标模型 ID */
function matchSwitchModel(input: string): string | undefined {
  // 匹配 "用 agnes-image 模型" 或 "换模型 agnes-image-21-flash"
  const modelPatterns: Array<{ pattern: RegExp; modelId: string }> = [
    { pattern: /agnes.*2\.1.*flash|agnes.*21.*flash/i, modelId: 'agnes-image-21-flash' },
    { pattern: /agnes.*2\.0.*flash|agnes.*20.*flash/i, modelId: 'agnes-image-2.0-flash' },
    { pattern: /sensenova.*u1.*fast|sensenova/i, modelId: 'sensenova-u1-fast' },
  ];

  for (const { pattern, modelId } of modelPatterns) {
    if (pattern.test(input)) {
      return modelId;
    }
  }

  // 匹配通用切换模型表述
  if (/换模型|切换模型|switch\s*model/i.test(input)) {
    // 如果没有指定具体模型，返回空，由 Agent 处理
    return undefined;
  }

  return undefined;
}

/** 从切换模型输入中提取 prompt */
function extractPromptFromSwitch(input: string): string | undefined {
  // 尝试提取模型名之后的内容作为 prompt
  const afterModel = input.replace(/.*(?:换模型|切换模型|用.*模型)[，,]?\s*/u, '').trim();
  return afterModel || undefined;
}

/**
 * 生成 Agent 回复文本
 */
export function generateAgentReply(intent: AgentIntent, result?: { url: string; model: string }): string {
  switch (intent.type) {
    case 'generate':
      if (result) {
        return `已使用 ${result.model} 为您生成图片 ✨`;
      }
      return '正在为您生成图片，请稍候...';
    case 'img2img':
      if (result) {
        return `已使用 ${result.model} 基于参考图为您生成图片 🎨`;
      }
      return '正在基于参考图生成图片，请稍候...';
    case 'multi-compose':
      if (result) {
        return `已使用 ${result.model} 将多张参考图合成为一张新图片 🖼️`;
      }
      return '正在合成多张参考图，请稍候...';
    case 'regenerate':
      if (result) {
        return `已使用 ${result.model} 重新生成图片 🔄`;
      }
      return '正在重新生成图片，请稍候...';
    case 'switch_model':
      return intent.targetModelId
        ? `已切换到模型 ${intent.targetModelId} ✅`
        : '请从左侧面板选择要切换的模型';
    default:
      return '您好！我是 AI 图像工坊助手，请描述您想要生成的图片。';
  }
}

/**
 * 生成 Agent 错误回复文本
 */
export function generateAgentErrorReply(error: unknown): string {
  const message = error instanceof Error ? error.message : '未知错误';
  return `生成失败：${message} 😔\n\n请检查：\n1. API Key 是否正确\n2. 网络连接是否正常\n3. Prompt 是否合规`;
}
