import type { AgentIntent, ChatMessage, GenerateParams } from '../types';
import { modelRegistry } from '../models/registry';
import { parseIntent, generateAgentReply, generateAgentErrorReply } from './prompts';
import { useChatStore } from '../store/chatStore';
import { getModelConfig, hasFeature } from '../config/models';

/**
 * Agent 核心 — 理解用户意图并调用对应模型 Tool
 *
 * 工作流程：
 * 1. 接收用户消息
 * 2. 解析意图（generate / regenerate / switch_model / img2img / multi-compose / unknown）
 * 3. 根据意图构建参数并调用模型 Tool
 * 4. 将结果写入 chatStore
 */
export class Agent {
  /** 处理用户输入 */
  async handleUserInput(userMessage: string): Promise<void> {
    const store = useChatStore.getState();
    const currentModelId = store.selectedModelId;
    const messages = store.messages;
    const referenceImageUrls = store.referenceImageUrls.length > 0
      ? store.referenceImageUrls
      : store.currentReferenceImageUrl
      ? [store.currentReferenceImageUrl]
      : undefined;

    // 解析意图 — 传入 referenceImageUrls 用于判断是否走 img2img 或 multi-compose
    const intent = parseIntent(userMessage, currentModelId, referenceImageUrls);

    // 处理切换模型意图
    if (intent.type === 'switch_model') {
      if (intent.targetModelId && modelRegistry.has(intent.targetModelId)) {
        store.setSelectedModelId(intent.targetModelId);
        const replyText = generateAgentReply(intent);
        store.addMessage({
          id: generateId(),
          type: 'agent-text',
          content: replyText,
          timestamp: Date.now(),
        });
      } else {
        store.addMessage({
          id: generateId(),
          type: 'agent-text',
          content: '请从左侧面板选择要切换的模型',
          timestamp: Date.now(),
        });
      }

      // 如果切换模型后还有 prompt，继续生成
      if (intent.prompt) {
        const refUrls = intent.referenceImageUrls || intent.referenceImageUrl ? [intent.referenceImageUrl!] : undefined;
        await this.executeGenerate(intent.prompt, intent.size, refUrls);
      }
      return;
    }

    // 处理重新生成意图
    if (intent.type === 'regenerate') {
      const lastImageMessage = findLastImageMessage(messages);
      if (lastImageMessage?.prompt) {
        const refUrls = intent.referenceImageUrls || intent.referenceImageUrl ? [intent.referenceImageUrl!] : undefined;
        await this.executeGenerate(lastImageMessage.prompt, intent.size || lastImageMessage.size, refUrls);
      } else {
        store.addMessage({
          id: generateId(),
          type: 'agent-text',
          content: '没有找到之前的图片，请先描述您想要生成的图片。',
          timestamp: Date.now(),
        });
      }
      return;
    }

    // 处理多图合成意图
    if (intent.type === 'multi-compose') {
      // 无参考图时提示用户上传
      if (!intent.referenceImageUrls || intent.referenceImageUrls.length === 0) {
        store.addMessage({
          id: generateId(),
          type: 'agent-text',
          content: '多图合成需要上传多张参考图，请先上传或 Ctrl+V 粘贴多张参考图 🖼️',
          timestamp: Date.now(),
        });
        return;
      }
      if (intent.prompt) {
        await this.executeGenerate(intent.prompt, intent.size, intent.referenceImageUrls);
      } else {
        store.addMessage({
          id: generateId(),
          type: 'agent-text',
          content: '请描述您想要如何合成这些图片，例如：将这两个角色合成到一个战斗场景中。',
          timestamp: Date.now(),
        });
      }
      return;
    }

    // 处理图生图意图
    if (intent.type === 'img2img') {
      // 无参考图时提示用户上传
      if (!intent.referenceImageUrl) {
        store.addMessage({
          id: generateId(),
          type: 'agent-text',
          content: '图生图需要上传参考图，请先上传或 Ctrl+V 粘贴参考图 🖼️',
          timestamp: Date.now(),
        });
        return;
      }
      if (intent.prompt) {
        await this.executeGenerate(intent.prompt, intent.size, [intent.referenceImageUrl]);
      } else {
        store.addMessage({
          id: generateId(),
          type: 'agent-text',
          content: '请描述您想要基于参考图生成的效果，例如：改成水彩画风格、转换为动漫风格等。',
          timestamp: Date.now(),
        });
      }
      return;
    }

    // 处理生成意图（包括 unknown 默认作为 prompt）
    if (intent.prompt) {
      await this.executeGenerate(intent.prompt, intent.size);
      return;
    }

    // 无法识别意图
    store.addMessage({
      id: generateId(),
      type: 'agent-text',
      content: '您好！我是 AI 图像工坊助手 🎨\n\n请描述您想要生成的图片，例如：\n• 帮我生成一只柴犬在樱花树下的图\n• 画一个赛博朋克风格的城市\n• 来一张 16:9 的日落风景图\n\n💡 上传参考图可进入图生图模式！\n💡 上传多张参考图可进入多图合成模式！',
      timestamp: Date.now(),
    });
  }

  /** 执行图像生成 */
  private async executeGenerate(prompt: string, size?: string, referenceImageUrls?: string[]): Promise<void> {
    const store = useChatStore.getState();

    // 根据参考图数量和模型功能自动选择合适的模型
    let currentModelId = store.selectedModelId;

    // 多图合成：只能使用 agnes-image-2.0-flash
    if (referenceImageUrls && referenceImageUrls.length > 1) {
      if (!hasFeature('agnes-image-2.0-flash', 'multi-image-compose')) {
        throw new Error('当前没有支持多图合成的模型');
      }
      currentModelId = 'agnes-image-2.0-flash';
    }
    // 图生图：检查当前模型是否支持，不支持则切换到支持的模型
    else if (referenceImageUrls && referenceImageUrls.length === 1) {
      if (!hasFeature(currentModelId, 'image-to-image')) {
        // 自动切换到支持图生图的模型（优先使用 agnes-image-2.0-flash）
        if (hasFeature('agnes-image-2.0-flash', 'image-to-image')) {
          currentModelId = 'agnes-image-2.0-flash';
        } else if (hasFeature('agnes-image-2.1-flash', 'image-to-image')) {
          currentModelId = 'agnes-image-2.1-flash';
        } else {
          throw new Error('当前没有支持图生图的模型');
        }
      }
    }
    // 文生图：使用当前选中的模型
    else {
      if (!hasFeature(currentModelId, 'text-to-image')) {
        throw new Error(`模型 "${currentModelId}" 不支持文生图`);
      }
    }

    // 添加 "正在生成" 消息
    const loadingId = generateId();
    const loadingText = referenceImageUrls && referenceImageUrls.length > 1
      ? '正在合成多张参考图，请稍候... 🖼️'
      : referenceImageUrls && referenceImageUrls.length === 1
      ? '正在基于参考图生成图片，请稍候... 🎨'
      : '正在为您生成图片，请稍候... 🎨';
    store.addMessage({
      id: loadingId,
      type: 'agent-text',
      content: loadingText,
      timestamp: Date.now(),
    });

    try {
      // 获取当前模型 Tool
      const tool = modelRegistry.getTool(currentModelId);
      if (!tool) {
        throw new Error(`模型 "${currentModelId}" 未注册，请检查模型配置`);
      }

      // 构建参数
      const params: GenerateParams = { prompt };
      if (size) {
        params.size = size;
      }
      // 图生图时传入单个 referenceImageUrl
      if (referenceImageUrls && referenceImageUrls.length === 1) {
        params.referenceImageUrl = referenceImageUrls[0];
      }
      // 多图合成时传入多个 referenceImageUrls
      if (referenceImageUrls && referenceImageUrls.length > 1) {
        params.referenceImageUrls = referenceImageUrls;
      }

      // 执行生成
      const result = await tool.execute(params);

      // 移除加载消息
      store.removeMessage(loadingId);

      // 确定意图类型
      let intentType: 'generate' | 'img2img' | 'multi-compose' = 'generate';
      if (referenceImageUrls && referenceImageUrls.length > 1) {
        intentType = 'multi-compose';
      } else if (referenceImageUrls && referenceImageUrls.length === 1) {
        intentType = 'img2img';
      }

      // 添加图片消息
      store.addMessage({
        id: generateId(),
        type: 'agent-image',
        content: generateAgentReply({ type: intentType, prompt, size }, result),
        timestamp: Date.now(),
        modelId: currentModelId,
        prompt,
        size: size,
        imageUrl: result.url,
      });
    } catch (error) {
      // 移除加载消息
      store.removeMessage(loadingId);

      // 添加错误消息
      store.addMessage({
        id: generateId(),
        type: 'agent-error',
        content: generateAgentErrorReply(error),
        timestamp: Date.now(),
        modelId: currentModelId,
        prompt,
        size,
      });
    }
  }
}

/** Agent 单例 */
export const agent = new Agent();

/** 查找最后一条图片消息 */
function findLastImageMessage(messages: ChatMessage[]): ChatMessage | undefined {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].type === 'agent-image') {
      return messages[i];
    }
  }
  return undefined;
}

/** 生成唯一 ID */
function generateId(): string {
  return `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}