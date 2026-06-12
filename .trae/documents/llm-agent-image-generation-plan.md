# LLM Agent 图像生成系统改造计划（轻量级方案）

## 一、任务概述

将当前的基于规则的简单 Agent 改造为基于大语言模型（LLM）的智能 Agent，采用轻量级方案：

* 不使用复杂的 Agent 框架（如 LangChain）

* 通过精心设计的提示词让 LLM 进行意图识别

* 实现简单的 Function Calling 机制调用三个生图模型工具

* 支持多个 LLM 选择（OpenAI GPT、Claude、国内模型）

* 移除左侧模型选择面板，让 Agent 自动选择模型

* 显示 Agent 的决策过程

* 支持多轮对话

## 二、当前状态分析

### 已有架构（基于规则的 Agent）

* **Agent 系统**：`src/agent/agent.ts` 和 `src/agent/prompts.ts` 使用关键词匹配和规则解析用户意图

* **模型选择**：用户需要从左侧面板手动选择模型

* **意图解析**：基于硬编码的关键词（如"生成"、"画"、"图生图"等）

* **参数提取**：通过正则表达式提取尺寸等参数

### 存在的问题

1. **不够智能**：无法理解复杂的自然语言描述
2. **用户体验差**：需要用户手动选择模型，不够自动化
3. **扩展性差**：添加新功能需要编写大量规则代码
4. **缺乏灵活性**：无法处理模糊或复杂的用户请求

### 已有的生图模型工具

1. **agnes-image-2.0-flash**：支持文生图、图生图、多图合成
2. **agnes-image-2.1-flash**：支持文生图、图生图
3. **sensenova-u1-fast**：支持文生图

这些工具已经实现，可以作为 LLM 的 Function Calling 工具。

## 三、改造方案（轻量级）

### 3.1 核心思路

**不使用复杂框架，直接实现**：

1. 用户输入自然语言描述
2. 调用 LLM API，传递精心设计的系统提示词
3. LLM 分析用户意图，返回结构化的决策（JSON 格式）
4. 根据决策调用对应的生图模型工具
5. 返回生成结果给用户

**关键点**：

* 系统提示词设计：让 LLM 理解三个工具的功能和使用场景

* 结构化输出：让 LLM 返回 JSON 格式的决策（选择的工具、参数等）

* 多轮对话：保存对话历史，让 LLM 有上下文

### 3.2 架构设计

**新架构流程**：

```
用户输入 → LLM API → 结构化决策 → 调用工具 → 返回结果
```

**组件结构**：

* `src/llm/client.ts`：LLM API 客户端（支持多个 LLM）

* `src/llm/prompts.ts`：系统提示词（定义三个工具的功能）

* `src/llm/parser.ts`：解析 LLM 返回的结构化决策

* `src/llm/agent.ts`：整合 LLM 和工具调用

* `src/config/llm.ts`：LLM 配置（API Key、模型选择等）

### 3.3 系统提示词设计

**提示词结构**：
```
你是一个智能图像生成助手。你有以下三个工具：

1. agnes_image_2_0_flash: 支持文生图、图生图和多图合成
   - 适用场景：快速创意生产、图像优化、营销视觉设计
   - 支持尺寸：1024x1024、1024x768、768x1024、512x512
   - 参数：prompt（必填）、size（可选，默认1024x1024）、referenceImageUrl（图生图时需要）、referenceImageUrls（多图合成时需要）

2. agnes_image_2_1_flash: 支持文生图和图生图
   - 适用场景：复杂视觉细节、丰富构图、高信息密度图像
   - 支持尺寸：1024x1024、1024x768、768x1024、512x512
   - 参数：prompt（必填）、size（可选，默认1024x1024）、referenceImageUrl（图生图时需要）

3. sensenova_u1_fast: 只支持文生图
   - 适用场景：快速文生图，支持中文 Prompt
   - 支持尺寸：1664x2496(2:3)、2496x1664(3:2)、1760x2368(3:4)、2368x1760(4:3)、1824x2272(4:5)、2272x1824(5:4)、2048x2048(1:1)、2752x1536(16:9)、1536x2752(9:16)、3072x1376(21:9)、1344x3136(9:21)
   - 参数：prompt（必填）、size（可选，默认2752x1536)

当用户描述图像生成需求时，你需要：
1. 分析用户意图（文生图、图生图、多图合成）
2. 选择最合适的工具
3. 提取必要的参数
4. 返回 JSON 格式的决策

返回格式：
{
  "tool": "工具名称",
  "reason": "选择原因",
  "parameters": {
    "prompt": "图像描述",
    "size": "尺寸（可选）",
    "referenceImageUrl": "参考图 URL（可选）",
    "referenceImageUrls": ["多个参考图 URL（可选）"]
  }
}
```

### 3.4 LLM API 客户端

**只支持国内模型**：
- 使用 OpenAI 兼容 API（国内模型通常支持）
- 不需要安装 OpenAI SDK 或 Claude SDK
- 直接使用 fetch API 调用

**支持的国内 LLM**：
1. **DeepSeek**：API endpoint: https://api.deepseek.com/v1/chat/completions
2. **Qwen（通义千问）**：API endpoint: https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation
3. **其他国内模型**：支持 OpenAI 兼容 API 的模型

**统一接口**：
```typescript
interface LLMConfig {
  provider: string; // 'deepseek' | 'qwen' | 'other'
  apiKey: string;
  baseUrl: string;
  model: string;
}

async function callLLM(config: LLMConfig, messages: Message[]): Promise<string> {
  const response = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      messages: messages,
    }),
  });
  const data = await response.json();
  return data.choices[0].message.content;
}
```

### 3.5 工具调用流程

**流程**：

1. 用户输入 + 系统提示词 + 对话历史 → LLM
2. LLM 返回 JSON 格式的决策
3. 解析 JSON，提取工具名称和参数
4. 调用对应的生图模型工具
5. 返回结果给用户，并添加到对话历史

### 3.6 UI 改造

**移除左侧模型选择面板**：

* 删除 `src/components/ModelSelector.tsx`

* 改造 `src/App.tsx`，移除左侧面板

**新的 UI 结构**：

* 顶部：LLM API Key 输入 + LLM 选择下拉框

* 中间：聊天界面（显示用户输入、Agent 决策、生成结果）

* 底部：参考图上传 + 输入框

**显示 Agent 决策过程**：

* 在聊天界面显示 Agent 的决策（选择的工具、原因、参数）

* 使用特殊的消息类型（如 `agent-decision`）

**支持多轮对话**：

* 保存对话历史

* 在每次调用 LLM 时传递历史消息

* 用户可以基于之前的生成结果继续对话

## 四、实施步骤

### Phase 1: LLM 客户端实现
1. 创建 `src/config/llm.ts`：LLM 配置文件（只支持国内模型）
2. 创建 `src/llm/client.ts`：实现国内 LLM 客户端（使用 fetch API）
3. 创建 `src/llm/prompts.ts`：系统提示词（包含工具尺寸信息）

### Phase 2: Agent 核心逻辑

1. 创建 `src/llm/parser.ts`：解析 LLM 返回的 JSON
2. 创建 `src/llm/agent.ts`：整合 LLM 和工具调用
3. 实现对话历史管理

### Phase 3: 状态管理更新

1. 改造 `src/store/chatStore.ts`：

   * 添加 LLM API Key 管理

   * 添加 LLM 选择状态

   * 添加对话历史管理

   * 添加 Agent 决策消息类型

### Phase 4: UI 改造

1. 改造 `src/App.tsx`：移除左侧模型选择面板
2. 改造 `src/components/ApiKeyInput.tsx`：支持 LLM API Key 输入
3. 改造 `src/components/ChatPanel.tsx`：显示 Agent 决策过程
4. 改造 `src/components/MessageBubble.tsx`：支持显示 Agent 决策消息
5. 创建 `src/components/LLMSelector.tsx`：LLM 选择下拉框

### Phase 5: 整合和测试

1. 整合 LLM Agent 和现有的生图模型工具
2. 测试 Agent 的智能选择能力
3. 测试各种场景（文生图、图生图、多图合成）
4. 测试多轮对话

## 五、关键决策

### 5.1 LLM API Key 管理

* 用户需要配置 LLM API Key（OpenAI、Claude、国内模型）

* UI 提供统一的 API Key 输入区域

* 根据用户选择的 LLM，使用对应的 API Key

### 5.2 对话历史管理

* 保存完整的对话历史（用户输入、Agent 决策、生成结果）

* 限制历史长度（避免 token 过多）

* 提供清空历史的按钮

### 5.3 错误处理

* LLM 返回格式错误时的处理

* 工具调用失败时的处理

* API Key 无效时的提示

## 六、预期成果

改造完成后，系统将具备：

1. **智能理解**：Agent 能够理解用户的自然语言描述
2. **自动选择**：Agent 自动选择合适的生图模型
3. **透明决策**：显示 Agent 的决策过程（选择了哪个模型、原因）
4. **多轮对话**：支持多轮对话，逐步优化生成结果
5. **多 LLM 支持**：用户可以选择不同的 LLM
6. **简化 UI**：移除模型选择面板，用户体验更简洁

## 七、风险和注意事项

### 7.1 LLM API Key 管理

* 需要用户配置多个 API Key（LLM + 生图模型）

* UI 需要清晰地区分不同的 API Key

### 7.2 成本考虑

* LLM API 调用会产生额外成本

* 需要优化提示词，减少不必要的 token

### 7.3 响应时间

* LLM Agent 需要先理解用户意图，再调用生图模型

* 整体响应时间会比直接调用生图模型更长

* 需要在 UI 中显示"正在分析"的状态

### 7.4 LLM 返回格式

* LLM 可能返回不符合预期的 JSON 格式

* 要设计容错机制，提示用户重新描述

## 八、文件清单

**新增文件**：
- `src/config/llm.ts`：LLM 配置（只支持国内模型）
- `src/llm/client.ts`：LLM API 客户端（使用 fetch API）
- `src/llm/prompts.ts`：系统提示词（包含工具尺寸信息）
- `src/llm/parser.ts`：JSON 解析器
- `src/llm/agent.ts`：Agent 核心逻辑
- `src/components/LLMSelector.tsx`：LLM 选择组件（国内模型下拉框）

**修改文件**：

* `src/App.tsx`：移除左侧面板

* `src/store/chatStore.ts`：添加 LLM 相关状态

* `src/components/ApiKeyInput.tsx`：支持 LLM API Key

* `src/components/ChatPanel.tsx`：显示 Agent 决策

* `src/components/MessageBubble.tsx`：支持 Agent 决策消息

* `src/types/index.ts`：添加新的消息类型

**删除文件**：

* `src/components/ModelSelector.tsx`：不再需要模型选择面板

* `src/agent/agent.ts`：替换为新的 LLM Agent

* `src/agent/prompts.ts`：替换为新的系统提示词

