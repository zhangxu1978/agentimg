import type { ImageModelTool } from '../types';

/** 模型注册中心 — 管理所有可用的图像生成模型 Tool */
class ModelRegistry {
  private tools: Map<string, ImageModelTool> = new Map();

  /** 注册一个模型 Tool */
  register(tool: ImageModelTool): void {
    if (this.tools.has(tool.id)) {
      console.warn(`Model tool "${tool.id}" is already registered. Overwriting.`);
    }
    this.tools.set(tool.id, tool);
  }

  /** 获取指定 ID 的模型 Tool */
  getTool(id: string): ImageModelTool | undefined {
    return this.tools.get(id);
  }

  /** 获取所有已注册的模型 Tool */
  getAllTools(): ImageModelTool[] {
    return Array.from(this.tools.values());
  }

  /** 检查指定 ID 的模型是否已注册 */
  has(id: string): boolean {
    return this.tools.has(id);
  }
}

/** 全局单例 */
export const modelRegistry = new ModelRegistry();
