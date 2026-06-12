# Agent Image Generation API

基于 LLM Agent 的图像生成 API 服务

## 功能特性

- 🤖 **智能模型选择**：通过 LLM Agent 自动分析用户需求，选择最合适的生图模型
- 🎨 **多种生成模式**：支持文生图、图生图、多图合成
- 🔧 **三个生图模型**：
  - Agnes Image 2.0 Flash（支持文生图、图生图、多图合成）
  - Agnes Image 2.1 Flash（支持文生图、图生图）
  - SenseNova U1 Fast（只支持文生图）
- 🌐 **支持国内 LLM**：DeepSeek、Qwen（通义千问）

## 环境配置

在 `.env` 文件中配置以下环境变量：

```env
# LLM 配置
LLM_API_KEY=your_llm_api_key
LLM_PROVIDER=deepseek  # deepseek 或 qwen
LLM_BASE_URL=https://api.deepseek.com/v1  # 可选
LLM_MODEL=deepseek-chat  # 可选

# 生图模型 API Keys
AGNES_API_KEY=your_agnes_api_key
SENSENOVA_API_KEY=your_sensenova_api_key

# 服务器配置
PORT=3401
```

## 启动服务

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run server:dev

# 或启动生产服务器
npm run server
```

## API 接口

### 1. 健康检查

```
GET /health
```

**响应示例：**
```json
{
  "status": "ok",
  "timestamp": 1699999999999,
  "version": "1.0.0"
}
```

### 2. 获取支持的模型列表

```
GET /api/models
```

**响应示例：**
```json
{
  "success": true,
  "data": [
    {
      "id": "agnes-image-2.0-flash",
      "name": "Agnes Image 2.0 Flash",
      "description": "支持文生图、图生图和多图合成",
      "supportedModes": ["text-to-image", "image-to-image", "multi-image"],
      "sizes": ["1024x1024", "1024x768", "768x1024", "512x512"]
    }
  ]
}
```

### 3. 生成图像（主要接口）

```
POST /api/generate
Content-Type: application/json
```

**请求示例：**

```json
{
  "prompt": "画一只可爱的柴犬在草地上奔跑",
  "llmProvider": "deepseek"
}
```

**文生图请求：**
```json
{
  "prompt": "画一只可爱的柴犬在草地上奔跑"
}
```

**图生图请求：**
```json
{
  "prompt": "将这张图转换成油画风格",
  "referenceImageUrl": "https://example.com/input.jpg"
}
```

**多图合成请求：**
```json
{
  "prompt": "将这两张图片中的人物合成到一起",
  "referenceImageUrls": [
    "https://example.com/person1.jpg",
    "https://example.com/person2.jpg"
  ]
}
```

**指定模型请求：**
```json
{
  "prompt": "画一只可爱的柴犬",
  "model": "sensenova-u1-fast"
}
```

**响应示例：**
```json
{
  "success": true,
  "data": {
    "imageUrl": "https://storage.googleapis.com/agnes-aigc/xxx.png",
    "model": "sensenova_u1_fast",
    "reason": "用户只描述了图像内容，没有其他特殊要求，优先使用快速的 SenseNova U1 Fast",
    "prompt": "画一只可爱的柴犬在草地上奔跑",
    "size": "2752x1536"
  }
}
```

**错误响应：**
```json
{
  "success": false,
  "error": "LLM API Key 未配置"
}
```

## 使用示例

### cURL

```bash
# 文生图
curl -X POST http://localhost:3401/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "画一只可爱的柴犬在草地上奔跑"
  }'

# 图生图
curl -X POST http://localhost:3401/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "将这张图转换成油画风格",
    "referenceImageUrl": "https://example.com/input.jpg"
  }'

# 多图合成
curl -X POST http://localhost:3401/api/generate \
  -H "Content-Type: application/json" \
  -d '{
    "prompt": "将这两张图片中的人物合成到一起",
    "referenceImageUrls": [
      "https://example.com/person1.jpg",
      "https://example.com/person2.jpg"
    ]
  }'
```

### JavaScript

```javascript
const response = await fetch('http://localhost:3401/api/generate', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    prompt: '画一只可爱的柴犬在草地上奔跑',
  }),
});

const result = await response.json();
console.log(result);
```

### Python

```python
import requests

response = requests.post('http://localhost:3401/api/generate', json={
    'prompt': '画一只可爱的柴犬在草地上奔跑'
})

result = response.json()
print(result)
```

## 工作流程

```
用户请求 → LLM Agent 分析 → 返回结构化决策 → 调用生图模型 → 返回结果
```

1. **LLM Agent 分析**：根据用户描述的 prompt 和参考图，自动分析需求
2. **选择模型**：根据分析结果，选择最合适的生图模型
3. **生成图像**：调用对应的生图模型 API 生成图像
4. **返回结果**：返回生成的图片 URL、使用的模型和选择原因

## 注意事项

- ⚠️ 确保配置了 LLM API Key
- 💡 如果使用图生图或多图合成，确保配置了对应的生图模型 API Key
- 🔒 生产环境中请妥善保管 API Keys
- 📝 Agent 的决策会被记录在日志中，方便调试
