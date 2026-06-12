/**
 * Agent API 主入口
 *
 * 提供 RESTful API 接口
 */

import dotenv from 'dotenv';
import express, { Request, Response } from 'express';
import cors from 'cors';
import { handleGenerateRequest } from './agentService';
import { DEFAULT_CONFIG } from './config';
import type { GenerateRequest, HealthCheckResponse } from './types';

// 加载环境变量
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3401;

// 中间件
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// 健康检查
app.get('/health', (_req: Request, res: Response) => {
  const response: HealthCheckResponse = {
    status: 'ok',
    timestamp: Date.now(),
    version: '1.0.0',
  };
  res.json(response);
});

/**
 * POST /api/generate
 *
 * 生成图像
 *
 * 请求体：
 * {
 *   "prompt": "用户需求描述",
 *   "referenceImageUrl": "参考图 URL（可选）",
 *   "referenceImageUrls": ["多个参考图 URL（可选）"],
 *   "llmProvider": "deepseek | qwen | other（可选）",
 *   "model": "agnes-image-2.0-flash | agnes-image-2.1-flash | sensenova-u1-fast（可选）"
 * }
 *
 * 响应：
 * {
 *   "success": true,
 *   "data": {
 *     "imageUrl": "生成的图片 URL",
 *     "model": "使用的模型",
 *     "reason": "选择该模型的原因",
 *     "prompt": "优化后的描述",
 *     "size": "图片尺寸"
 *   }
 * }
 */
app.post('/api/generate', async (req: Request, res: Response) => {
  try {
    const request: GenerateRequest = req.body;

    // 验证必填字段
    if (!request.prompt) {
      return res.status(400).json({
        success: false,
        error: '缺少必填字段: prompt',
      });
    }

    // 获取配置
    const config = {
      llmApiKey: process.env.LLM_API_KEY || DEFAULT_CONFIG.llmApiKey,
      llmProvider: request.llmProvider || DEFAULT_CONFIG.llmProvider,
      agnesApiKey: process.env.AGNES_API_KEY || DEFAULT_CONFIG.agnesApiKey,
      sensenovaApiKey: process.env.SENSENOVA_API_KEY || DEFAULT_CONFIG.sensenovaApiKey,
    };

    // 验证 LLM API Key
    if (!config.llmApiKey) {
      return res.status(400).json({
        success: false,
        error: 'LLM API Key 未配置',
      });
    }

    // 调用 Agent 服务
    console.log('\n========================================');
    console.log('🎯 收到生成请求');
    console.log('📝 Prompt:', request.prompt);
    if (request.referenceImageUrl) {
      console.log('🖼️ 参考图:', request.referenceImageUrl);
    }
    if (request.referenceImageUrls) {
      console.log('🖼️ 多图合成:', request.referenceImageUrls.length, '张参考图');
    }
    console.log('========================================\n');

    const result = await handleGenerateRequest(request, config);

    if (!result.success) {
      return res.status(500).json(result);
    }

    console.log('\n========================================');
    console.log('✅ 生成成功');
    console.log('🎨 模型:', result.data?.model);
    console.log('📋 原因:', result.data?.reason);
    console.log('🔗 URL:', result.data?.imageUrl);
    console.log('========================================\n');

    res.json(result);
  } catch (error) {
    console.error('❌ API 错误:', error);
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : '未知错误',
    });
  }
});

/**
 * GET /api/models
 *
 * 获取支持的模型列表
 */
app.get('/api/models', (_req: Request, res: Response) => {
  res.json({
    success: true,
    data: [
      {
        id: 'agnes-image-2.0-flash',
        name: 'Agnes Image 2.0 Flash',
        description: '支持文生图、图生图和多图合成',
        supportedModes: ['text-to-image', 'image-to-image', 'multi-image'],
        sizes: ['1024x1024', '1024x768', '768x1024', '512x512'],
      },
      {
        id: 'agnes-image-2.1-flash',
        name: 'Agnes Image 2.1 Flash',
        description: '支持文生图和图生图，优化高信息密度图像',
        supportedModes: ['text-to-image', 'image-to-image'],
        sizes: ['1024x1024', '1024x768', '768x1024', '512x512'],
      },
      {
        id: 'sensenova-u1-fast',
        name: 'SenseNova U1 Fast',
        description: '快速文生图，支持中文 Prompt',
        supportedModes: ['text-to-image'],
        sizes: ['1664x2496', '2496x1664', '1760x2368', '2368x1760', '1824x2272', '2272x1824', '2048x2048', '2752x1536', '1536x2752', '3072x1376', '1344x3136'],
      },
    ],
  });
});

// 启动服务器
app.listen(PORT, () => {
  console.log('╔════════════════════════════════════════╗');
  console.log('║   🎨 Agent Image Generation API Server  ║');
  console.log('╠════════════════════════════════════════╣');
  console.log(`║   🚀 Server running on port ${PORT}        ║`);
  console.log('║   📖 Endpoints:                         ║');
  console.log('║   - GET  /health                       ║');
  console.log('║   - POST /api/generate                  ║');
  console.log('║   - GET  /api/models                    ║');
  console.log('╚════════════════════════════════════════╝');
});

export default app;
