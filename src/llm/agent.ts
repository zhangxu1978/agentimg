/**
 * LLM Agent 核心逻辑
 *
 * 整合 LLM 和工具调用，实现智能图像生成
 */

import type { LLMConfig } from '../config/llm';
import { callLLM, type LLMMessage } from './client';
import { SYSTEM_PROMPT, buildUserMessage } from './prompts';
import { parseAgentDecision, validateDecision, isFinishDecision, type AgentDecision } from './parser';
import { modelRegistry } from '../models/registry';
import type { GenerateParams, GenerateResult, MultiRoundResult } from '../types';

/** 最大循环调用次数 */
export const MAX_ITERATIONS = 10;

/** 是否启用调试模式 */
export const DEBUG_MODE = true;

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
    
    // 调试日志：Agent 创建
    if (DEBUG_MODE) {
      console.log('=== LLMAgent 创建成功 ===');
    //  console.log('配置信息:', JSON.stringify(config, null, 2));
     // console.log('系统提示词长度:', SYSTEM_PROMPT.length);
    }
  }

  /**
   * 处理用户输入（单轮调用）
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

    // 如果是结束决策，不执行工具
    if (isFinishDecision(decision)) {
      return { decision };
    }

    // 调用对应的工具
    const result = await this.executeTool(decision);

    return { decision, result };
  }

  /**
   * 处理用户输入（多轮调用）
   *
   * @param userInput 用户输入
   * @param referenceImageUrls 参考图 URL（可选）
   * @param onIteration 每轮执行后的回调函数
   * @param forcedModelId 强制使用的模型 ID（可选，为 'auto' 时由 Agent 自主选择）
   * @returns 多轮执行结果
   */
  async handleUserInputMultiRound(
    userInput: string,
    referenceImageUrls?: string[],
    onIteration?: (decision: AgentDecision, iteration: number, result?: GenerateResult) => void,
    forcedModelId: string = 'auto'
  ): Promise<MultiRoundResult> {
    const results: GenerateResult[] = [];
    let iteration = 0;

    // 构建初始用户消息
    const userMessage = buildUserMessage(userInput, referenceImageUrls);
    this.conversationHistory.push(userMessage);

    while (iteration < MAX_ITERATIONS) {
      iteration++;

      try {
        // 调试日志：输出当前对话历史
        if (DEBUG_MODE) {
          console.log(`\n=== 第 ${iteration} 轮调用 ===`);
          console.log(`对话历史长度: ${this.conversationHistory.length}`);
          console.log(`最后一条消息:`, JSON.stringify(this.conversationHistory[this.conversationHistory.length - 1], null, 2));
          console.log(`强制模型: ${forcedModelId}`);
        }

        let decision: AgentDecision;
        
        if (forcedModelId !== 'auto') {
          // 使用指定的模型，直接构建决策
          const modelTool = modelRegistry.getTool(forcedModelId);
          if (!modelTool) {
            throw new Error(`指定的模型 "${forcedModelId}" 不存在`);
          }
          
          // 构建参数，包含参考图
          const parameters: Record<string, unknown> = {
            prompt: userInput,
          };
          
          // 如果有参考图，添加到参数中
          if (referenceImageUrls && referenceImageUrls.length > 0) {
            if (referenceImageUrls.length === 1) {
              parameters.referenceImageUrl = referenceImageUrls[0];
            } else {
              parameters.referenceImageUrls = referenceImageUrls;
            }
          }
          
          decision = {
            tool: forcedModelId,
            reason: '用户指定模型',
            parameters,
          };
          
          // 调试日志
          if (DEBUG_MODE) {
            console.log(`\n使用指定模型: ${forcedModelId}`);
            console.log(`参考图:`, referenceImageUrls);
          }
        } else {
          // 调用 LLM，获取决策
          const llmResponse = await callLLM(this.config, this.conversationHistory);

          // 调试日志：输出 LLM 返回内容
          if (DEBUG_MODE) {
            console.log(`\nLLM 返回内容:`);
            console.log(llmResponse);
          }

          // 解析决策
          decision = parseAgentDecision(llmResponse);

          // 调试日志：输出解析结果
          if (DEBUG_MODE) {
            console.log(`\n解析后的决策:`);
            console.log(JSON.stringify(decision, null, 2));
            console.log(`是否为结束决策: ${isFinishDecision(decision)}`);
          }

          // 添加 LLM 响应到对话历史
          this.conversationHistory.push({
            role: 'assistant',
            content: llmResponse,
          });
        }

        // 检查是否为结束决策（仅在 Agent 自主选择时有效）
        if (forcedModelId === 'auto' && isFinishDecision(decision)) {
          // 调用回调
          onIteration?.(decision, iteration);
          break;
        }

        // 验证决策（仅在 Agent 自主选择时验证）
        if (forcedModelId === 'auto') {
          const generatedUrls = results.map(r => r.url);
          validateDecision(decision, referenceImageUrls, generatedUrls);
        }

        // 执行工具
        const result = await this.executeTool(decision);
        results.push(result);

        // 将工具执行结果添加到对话历史（两种模式都需要）
        const toolResultMessage: LLMMessage = {
          role: 'user',
          content: `工具执行结果：使用 ${result.model} 成功生成图像，URL: ${result.url}`,
        };
        
        // 调试日志：输出将要发送给 LLM 的工具执行结果
        if (DEBUG_MODE) {
          console.log(`\n准备发送给 LLM 的工具执行结果:`);
          console.log(JSON.stringify(toolResultMessage, null, 2));
        }
        
        this.conversationHistory.push(toolResultMessage);

        // 调用回调
        onIteration?.(decision, iteration, result);

      } catch (error) {
        console.error(`第 ${iteration} 轮执行失败:`, error);
        return {
          results,
          status: 'error',
          message: error instanceof Error ? error.message : '未知错误',
        };
      }
    }

    if (iteration >= MAX_ITERATIONS) {
      return {
        results,
        status: 'finished',
        message: `已达到最大调用次数 ${MAX_ITERATIONS}`,
      };
    }

    return {
      results,
      status: 'finished',
      message: '任务完成',
    };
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
      prompt: parameters.prompt!,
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