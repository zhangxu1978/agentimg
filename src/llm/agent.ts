/**
 * LLM Agent 核心逻辑
 *
 * 整合 LLM 和工具调用，实现智能图像生成
 */

import type { LLMConfig } from '../config/llm';
import { callLLM, type LLMMessage } from './client';
import { SYSTEM_PROMPT, buildUserMessage } from './prompts';
import { parseAgentDecision, validateDecision, type AgentDecision } from './parser';
import { modelRegistry } from '../models/registry';
import type { GenerateParams, GenerateResult } from '../types';

/**
 * LLM Agent 类
 *
 * 负责理解用户意图，选择合适的工具，并调用工具生成图像
 */
export class LLMAgent {
  private config: LLMConfig;
  private conversationHistory: LLMMessage[] = [];

  constructor(config: LLMConfig) {
    this.config = config;
    // 初始化对话历史，添加系统提示词
    this.conversationHistory = [
      {
        role: 'system',
        content: SYSTEM_PROMPT,
      },
    ];
  }

  /**
   * 处理用户输入
   *
   * @param userInput 用户输入
   * @param referenceImageUrls 参考图 URL（可选）
   * @returns Agent 决策和生成结果
   */
  async handleUserInput(
    userInput: string,
    referenceImageUrls?: string[]
  ): Promise<{ decision: AgentDecision; result?: GenerateResult }> {
    // 构建用户消息
    const userMessage = buildUserMessage(userInput, referenceImageUrls);

    // 添加到对话历史
    this.conversationHistory.push(userMessage);

    // 调用 LLM，获取决策
    const llmResponse = await callLLM(this.config, this.conversationHistory);

    // 解析决策
    const decision = parseAgentDecision(llmResponse);

    // 验证决策
    validateDecision(decision, referenceImageUrls);

    // 添加 LLM 响应到对话历史
    this.conversationHistory.push({
      role: 'assistant',
      content: llmResponse,
    });

    // 调用对应的工具
    const result = await this.executeTool(decision);

    return { decision, result };
  }

  /**
   * 执行工具
   *
   * @param decision Agent 决策
   * @returns 生成结果
   */
  private async executeTool(decision: AgentDecision): Promise<GenerateResult> {
    const { tool, parameters } = decision;

    // 将工具名称转换为模型 ID
    const modelId = this.toolNameToModelId(tool);

    // 获取工具实例
    const toolInstance = modelRegistry.getTool(modelId);
    if (!toolInstance) {
      throw new Error(`工具 "${modelId}" 未注册`);
    }

    // 构建生成参数
    const generateParams: GenerateParams = {
      prompt: parameters.prompt,
    };

    // 添加尺寸（如果有）
    if (parameters.size) {
      generateParams.size = parameters.size;
    }

    // 添加参考图（如果有）
    if (parameters.referenceImageUrl) {
      generateParams.referenceImageUrl = parameters.referenceImageUrl;
    }
    if (parameters.referenceImageUrls) {
      generateParams.referenceImageUrls = parameters.referenceImageUrls;
    }

    // 执行工具
    const result = await toolInstance.execute(generateParams);

    return result;
  }

  /**
   * 工具名称转换为模型 ID
   *
   * @param toolName 工具名称
   * @returns 模型 ID
   */
  private toolNameToModelId(toolName: string): string {
    const mapping: Record<string, string> = {
      agnes_image_2_0_flash: 'agnes-image-2.0-flash',
      agnes_image_2_1_flash: 'agnes-image-2.1-flash',
      sensenova_u1_fast: 'sensenova-u1-fast',
    };

    return mapping[toolName] || toolName;
  }

  /**
   * 清空对话历史
   */
  clearHistory(): void {
    this.conversationHistory = [
      {
        role: 'system',
        content: SYSTEM_PROMPT,
      },
    ];
  }

  /**
   * 获取对话历史
   */
  getHistory(): LLMMessage[] {
    return this.conversationHistory;
  }
}

/** 创建 LLM Agent 实例 */
export function createLLMAgent(config: LLMConfig): LLMAgent {
  return new LLMAgent(config);
}