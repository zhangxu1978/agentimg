# Agent 图像生成工具改造计划

## 一、任务概述

根据三个文档文件（Agnes-Image-2.0-Flash、Agnes-Image-2.1-Flash、sensenova-u1-fast）为 Agent 创建三种图像生成工具，并将模型配置存储到 TypeScript 配置文件中。

## 二、当前状态分析

### 已有架构
- **模型注册系统**：`src/models/registry.ts` 提供统一的模型注册中心
- **模型工具接口**：`src/types/index.ts` 定义了 `ImageModelTool` 接口
- **Agent 系统**：`src/agent/agent.ts` 和 `src/agent/prompts.ts` 处理用户意图解析和模型调用
- **API 客户端**：`src/api/client.ts` 提供统一的 HTTP 请求封装
- **状态管理**：`src/store/chatStore.ts` 使用 Zustand 管理聊天状态和模型注册

### 已有模型实现
1. **agnes-image-2.0-flash**（`src/models/agnes-image-20-flash.ts`）
   - 当前实现：只支持图生图
   - 文档要求：支持文生图、图生图、多图合成
   - 问题：实现不完整，缺少文生图和多图合成功能

2. **agnes-image-2.1-flash**（`src/models/agnes-image-21-flash.ts`）
   - 当前实现：只支持文生图
   - 文档要求：支持文生图和图生图
   - 问题：缺少图生图功能

3. **sensenova-u1-fast**
   - 当前状态：未实现
   - 文档要求：只支持文生图
   - API endpoint：https://token.sensenova.cn/v1/images/generations（不同于 Agnes）

### 配置管理现状
- API Key：通过 `.env` 文件（`VITE_AGNES_API_KEY`）和 localStorage 管理
- API endpoint：硬编码在 `vite.config.ts` 的代理配置中
- 模型配置：分散在各个模型工具文件中

## 三、改造方案

### 3.1 创建统一的配置文件

**文件路径**：`src/config/models.ts`

**配置结构**：
```typescript
export interface ModelConfig {
  id: string;
  name: string;
  description: string;
  provider: string;
  apiEndpoint: string;
  apiKeyEnvKey: string;
  supportedFeatures: ('text-to-image' | 'image-to-image' | 'multi-image-compose')[];
  supportedSizes: string[];
  defaultSize: string;
  color: string;
  pricing: string;
}
```

**配置内容**：
- Agnes-Image-2.0-Flash：支持文生图、图生图、多图合成
- Agnes-Image-2.1-Flash：支持文生图、图生图
- sensenova-u1-fast：只支持文生图，使用独立的 API endpoint

### 3.2 改造 API 客户端

**文件**：`src/api/client.ts`

**改造内容**：
1. 创建多个 API 客户端实例，每个对应不同的服务商
   - `agnesApiClient`：用于 Agnes 模型（https://apihub.agnes-ai.com）
   - `sensenovaApiClient`：用于 sensenova 模型（https://token.sensenova.cn）

2. 支持从配置文件读取 API endpoint

3. 支持多个独立的 API Key 管理（localStorage 键名区分）

### 3.3 改造模型工具实现

#### 3.3.1 agnes-image-2.0-flash

**文件**：`src/models/agnes-image-20-flash.ts`

**改造内容**：
1. 支持文生图（无参考图时）
2. 支持图生图（有单个参考图时）
3. 支持多图合成（有多个参考图时）
4. 根据参数自动判断使用哪种模式
5. 正确处理 `extra_body` 参数（根据文档，`image` 应放在顶层或 `extra_body` 中）

#### 3.3.2 agnes-image-2.1-flash

**文件**：`src/models/agnes-image-21-flash.ts`

**改造内容**：
1. 支持文生图（保持现有功能）
2. 支持图生图（添加新功能）
3. 正确处理 `extra_body` 参数

#### 3.3.3 sensenova-u1-fast（新增）

**文件**：`src/models/sensenova-u1-fast.ts`

**实现内容**：
1. 只支持文生图
2. 使用 sensenova API 客户端
3. 支持文档中指定的 11 种尺寸
4. 使用独立的 API Key（`sensenova_api_key`）

### 3.4 更新 Agent 系统

**文件**：`src/agent/prompts.ts`

**改造内容**：
1. 更新意图解析逻辑，支持多图合成意图识别
2. 添加多图合成关键词（如"合成"、"组合"、"融合"等）
3. 更新模型切换逻辑，支持三个模型

**文件**：`src/agent/agent.ts`

**改造内容**：
1. 支持多图合成意图的处理
2. 根据模型配置自动选择合适的工具
3. 支持多个参考图的传递

### 3.5 更新状态管理

**文件**：`src/store/chatStore.ts`

**改造内容**：
1. 注册三个模型工具
2. 支持多个 API Key 的存储和管理
3. 支持多个参考图的存储（用于多图合成）

### 3.6 更新 UI 组件

**文件**：`src/components/ApiKeyInput.tsx`

**改造内容**：
1. 支持多个 API Key 的输入（根据当前选中的模型显示对应的 API Key 输入框）
2. 或提供一个统一的 API Key 管理面板

**文件**：`src/components/ReferenceImageInput.tsx`

**改造内容**：
1. 支持上传多个参考图（用于多图合成）
2. 显示当前已上传的参考图列表
3. 支持删除单个参考图

**文件**：`src/components/ModelSelector.tsx`

**改造内容**：
1. 显示三个模型及其支持的功能
2. 根据模型配置动态显示支持的尺寸选项

### 3.7 更新 Vite 配置

**文件**：`vite.config.ts`

**改造内容**：
添加 sensenova API 的代理配置：
```typescript
proxy: {
  '/api/agnes': {
    target: 'https://apihub.agnes-ai.com',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api\/agnes/, ''),
  },
  '/api/sensenova': {
    target: 'https://token.sensenova.cn',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/api/sensenova/, ''),
  },
}
```

### 3.8 更新环境变量文件

**文件**：`.env.example`

**改造内容**：
添加两个 API Key 的示例：
```
VITE_AGNES_API_KEY=your-agnes-api-key-here
VITE_SENSENOVA_API_KEY=your-sensenova-api-key-here
```

## 四、实施步骤

### Phase 1: 配置文件和 API 客户端改造
1. 创建 `src/config/models.ts` 配置文件
2. 改造 `src/api/client.ts`，支持多个 API 客户端
3. 更新 `vite.config.ts`，添加 sensenova 代理配置
4. 更新 `.env.example`

### Phase 2: 模型工具改造
1. 改造 `agnes-image-2.0-flash.ts`，支持完整功能
2. 改造 `agnes-image-2.1-flash.ts`，添加图生图功能
3. 创建 `sensenova-u1-fast.ts` 新模型工具

### Phase 3: Agent 和状态管理更新
1. 更新 `src/agent/prompts.ts`，支持多图合成意图
2. 更新 `src/agent/agent.ts`，支持多图合成处理
3. 更新 `src/store/chatStore.ts`，注册三个模型并支持多个 API Key

### Phase 4: UI 组件更新
1. 改造 `ApiKeyInput.tsx`，支持多个 API Key 输入
2. 改造 `ReferenceImageInput.tsx`，支持多图上传
3. 改造 `ModelSelector.tsx`，显示三个模型信息

### Phase 5: 类型定义更新
1. 更新 `src/types/index.ts`，添加多图合成相关类型定义

## 五、关键决策

### 5.1 API 参数处理
根据文档分析：
- **Agnes-Image-2.0-Flash**：
  - 文生图：不需要传 `image`，`response_format` 放在 `extra_body` 中
  - 图生图：`image` 放在顶层或 `extra_body` 中，不需要传 `tags`
  - 多图合成：`image` 数组传入多个 URL

- **Agnes-Image-2.1-Flash**：
  - 文生图：不需要传 `image`，`response_format` 放在 `extra_body` 中
  - 图生图：`image` 放在顶层或 `extra_body` 中

- **sensenova-u1-fast**：
  - 文生图：只需要 `model`、`prompt`、`size`（可选）、`n`（可选）

### 5.2 多图合成实现
- 用户上传多个参考图时，Agent 自动识别为多图合成意图
- 调用支持多图合成的模型（目前只有 agnes-image-2.0-flash）
- Prompt 中应描述如何组合多个图片

### 5.3 API Key 存储
- localStorage 键名：`agnes_api_key`、`sensenova_api_key`
- 环境变量：`VITE_AGNES_API_KEY`、`VITE_SENSENOVA_API_KEY`
- UI 提供独立的输入框或统一管理面板

## 六、验证方案

### 6.1 功能测试
1. 测试三个模型的文生图功能
2. 测试 agnes-image-2.0-flash 和 agnes-image-2.1-flash 的图生图功能
3. 测试 agnes-image-2.0-flash 的多图合成功能
4. 测试模型切换功能
5. 测试多个 API Key 的存储和切换

### 6.2 错误处理测试
1. 测试缺少 API Key 时的提示
2. 测试网络错误时的提示
3. 测试参数错误时的提示

### 6.3 UI 测试
1. 测试多图上传和显示
2. 测试 API Key 输入和保存
3. 测试模型选择和尺寸选择

## 七、风险和注意事项

### 7.1 API 参数兼容性
- 不同模型的 API 参数结构不同，需要仔细处理
- Agnes 模型的 `extra_body` 参数位置容易出错

### 7.2 多图合成复杂性
- 多图合成的 Prompt 编写需要用户指导
- 需要在 UI 中提供清晰的提示

### 7.3 API Key 管理
- 需要确保不同模型的 API Key 不会混淆
- localStorage 键名需要明确区分

### 7.4 代理配置
- sensenova API endpoint 不同于 Agnes，需要正确配置代理

## 八、预期成果

改造完成后，系统将具备：
1. 三个完整的图像生成模型工具，各自支持文档中定义的功能
2. 统一的 TypeScript 配置文件管理所有模型配置
3. 支持多个独立 API Key 的管理
4. 支持多图合成功能
5. 更完善的 Agent 意图解析和模型调用系统
6. 更友好的 UI 交互体验