import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Box,
  TextField,
  IconButton,
  Typography,
  CircularProgress,
  Chip,
  Tooltip,
  Switch,
  Select,
  MenuItem,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import RepeatIcon from '@mui/icons-material/Repeat';
import { useChatStore } from '../store/chatStore';
import { createLLMAgent, MAX_ITERATIONS } from '../llm/agent';
import { isFinishDecision, type AgentDecision } from '../llm/parser';
import { ReferenceImageInput } from './ReferenceImageInput';
import { SettingsPanel } from './SettingsPanel';
import { modelRegistry } from '../models/registry';
import type { GenerateResult } from '../types';

/** 聊天面板组件 */
export function ChatPanel(): React.ReactElement {
  const {
    messages,
    llmConfig,
    isGenerating,
    setIsGenerating,
    clearMessages,
    referenceImageUrls,
    currentReferenceImageUrl,
    clearReferenceImages,
    themeConfig,
  } = useChatStore();
  const [inputValue, setInputValue] = useState('');
  const [enableMultiRound, setEnableMultiRound] = useState(false);
  const [selectedModelForMultiRound, setSelectedModelForMultiRound] = useState<string>('auto');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const availableModels = modelRegistry.getAllTools();

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 发送消息
  const handleSend = useCallback(async () => {
    const trimmed = inputValue.trim();
    if (!trimmed || isGenerating) return;

    // 检查 LLM API Key
    if (!llmConfig.apiKey) {
      useChatStore.getState().addMessage({
        id: `error_${Date.now()}`,
        type: 'agent-error',
        content: '请先配置 LLM API Key',
        timestamp: Date.now(),
      });
      return;
    }

    // 保存当前参考图 URL 并清除
    const currentReferenceUrls = referenceImageUrls.length > 0 ? referenceImageUrls : currentReferenceImageUrl ? [currentReferenceImageUrl] : [];
    clearReferenceImages();

    // 添加用户消息
    useChatStore.getState().addMessage({
      id: `user_${Date.now()}`,
      type: 'user',
      content: trimmed,
      timestamp: Date.now(),
      referenceImageUrl: currentReferenceUrls.length === 1 ? currentReferenceUrls[0] : undefined,
    });

    setInputValue('');
    setIsGenerating(true);

    // 添加加载消息
    const loadingId = `loading_${Date.now()}`;
    useChatStore.getState().addMessage({
      id: loadingId,
      type: 'agent-text',
      content: '🧠 正在分析您的需求...',
      timestamp: Date.now(),
    });

    try {
      // 创建 LLM Agent
      const agent = createLLMAgent(llmConfig);
      
      console.log('=== ChatPanel 调试信息 ===');
      console.log('enableMultiRound:', enableMultiRound);
      console.log('selectedModelForMultiRound:', selectedModelForMultiRound);
      console.log('llmConfig:', JSON.stringify(llmConfig));

      if (enableMultiRound) {
        console.log('=== 进入多轮调用模式 ===');
        // 多轮调用模式
        useChatStore.getState().removeMessage(loadingId);
        
        const modelInfo = selectedModelForMultiRound === 'auto' 
          ? 'Agent 自主选择' 
          : modelRegistry.getTool(selectedModelForMultiRound)?.name || selectedModelForMultiRound;
        
        useChatStore.getState().addMessage({
          id: `multi_round_start_${Date.now()}`,
          type: 'agent-text',
          content: `🔄 已启用多轮调用模式，最大调用次数：${MAX_ITERATIONS}，模型：${modelInfo}`,
          timestamp: Date.now(),
        });

        // 多轮回调函数
        const onIteration = (decision: AgentDecision, iteration: number, result?: GenerateResult) => {
          if (isFinishDecision(decision)) {
            // 结束决策
            useChatStore.getState().addMessage({
              id: `finish_${Date.now()}`,
              type: 'agent-text',
              content: `🎉 ${decision.reason}`,
              timestamp: Date.now(),
            });
          } else {
            // 添加决策消息
            useChatStore.getState().addMessage({
              id: `decision_${Date.now()}`,
              type: 'agent-decision',
              content: `🤖 第 ${iteration} 轮 - ${selectedModelForMultiRound === 'auto' ? 'Agent 选择' : '指定'}使用 **${selectedModelForMultiRound === 'auto' ? decision.tool : modelInfo}** 工具\n\n📋 选择原因：${selectedModelForMultiRound === 'auto' ? decision.reason : '用户指定模型'}`,
              timestamp: Date.now(),
              decision: {
                tool: selectedModelForMultiRound === 'auto' ? decision.tool : selectedModelForMultiRound,
                reason: selectedModelForMultiRound === 'auto' ? decision.reason : '用户指定模型',
                parameters: {
                  prompt: decision.parameters.prompt || '',
                  size: decision.parameters.size,
                  referenceImageUrl: decision.parameters.referenceImageUrl,
                  referenceImageUrls: decision.parameters.referenceImageUrls,
                },
              },
            });

            // 添加图片消息
            if (result) {
              useChatStore.getState().addMessage({
                id: `image_${Date.now()}`,
                type: 'agent-image',
                content: `✅ 第 ${iteration} 轮图片生成成功！`,
                timestamp: Date.now(),
                modelId: result.model,
                prompt: decision.parameters.prompt || '',
                size: decision.parameters.size,
                imageUrl: result.url,
              });
            }
          }
        };

        // 调用多轮方法
        const multiResult = await agent.handleUserInputMultiRound(trimmed, currentReferenceUrls, onIteration, selectedModelForMultiRound);

        if (multiResult.status === 'error') {
          useChatStore.getState().addMessage({
            id: `error_${Date.now()}`,
            type: 'agent-error',
            content: `❌ 多轮调用失败：${multiResult.message}`,
            timestamp: Date.now(),
          });
        } else if (multiResult.message) {
          useChatStore.getState().addMessage({
            id: `info_${Date.now()}`,
            type: 'agent-text',
            content: `ℹ️ ${multiResult.message}`,
            timestamp: Date.now(),
          });
        }
      } else {
        // 单轮调用模式
        // 调用 Agent
        const { decision, result } = await agent.handleUserInput(trimmed, currentReferenceUrls);

        // 移除加载消息
        useChatStore.getState().removeMessage(loadingId);

        // 添加决策消息
        useChatStore.getState().addMessage({
          id: `decision_${Date.now()}`,
          type: 'agent-decision',
          content: `🤖 Agent 选择使用 **${decision.tool}** 工具\n\n📋 选择原因：${decision.reason}`,
          timestamp: Date.now(),
          decision: {
            tool: decision.tool,
            reason: decision.reason,
            parameters: {
              prompt: decision.parameters.prompt || '',
              size: decision.parameters.size,
              referenceImageUrl: decision.parameters.referenceImageUrl,
              referenceImageUrls: decision.parameters.referenceImageUrls,
            },
          },
        });

        // 添加图片消息
        if (result) {
          useChatStore.getState().addMessage({
            id: `image_${Date.now()}`,
            type: 'agent-image',
            content: `✅ 图片生成成功！`,
            timestamp: Date.now(),
            modelId: result.model,
            prompt: decision.parameters.prompt || '',
            size: decision.parameters.size,
            imageUrl: result.url,
          });
        }
      }
    } catch (error) {
      // 移除加载消息
      useChatStore.getState().removeMessage(loadingId);

      // 添加错误消息
      const errorMsg = error instanceof Error ? error.message : '未知错误';
      useChatStore.getState().addMessage({
        id: `error_${Date.now()}`,
        type: 'agent-error',
        content: `❌ 生成失败：${errorMsg}`,
        timestamp: Date.now(),
      });
    } finally {
      setIsGenerating(false);
    }
  }, [inputValue, isGenerating, llmConfig, referenceImageUrls, currentReferenceImageUrl, clearReferenceImages, setIsGenerating, enableMultiRound, selectedModelForMultiRound]);

  // 清空消息
  const handleClear = useCallback(() => {
    clearMessages();
  }, [clearMessages]);

  // 判断当前模式
  const currentReferenceUrls = referenceImageUrls.length > 0 ? referenceImageUrls : currentReferenceImageUrl ? [currentReferenceImageUrl] : [];
  const isMultiComposeMode = currentReferenceUrls.length > 1;
  const isImg2ImgMode = currentReferenceUrls.length === 1;

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        bgcolor: themeConfig.bgSecondary,
        color: themeConfig.textPrimary,
      }}
    >
      {/* 顶部栏 */}
      <Box
        sx={{
          p: 2,
          borderBottom: `1px solid ${themeConfig.borderColor}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          bgcolor: themeConfig.bgPrimary,
        }}
      >
        <Box className="flex items-center gap-2">
          <AutoAwesomeIcon sx={{ color: themeConfig.accentColor, fontSize: 28 }} />
          <Typography variant="h6" sx={{ color: themeConfig.textPrimary, fontWeight: 700, letterSpacing: 1 }}>
            AI 图像工坊
          </Typography>
          {/* 模式指示 */}
          <Chip
            label={isMultiComposeMode ? '多图合成' : isImg2ImgMode ? '图生图' : '文生图'}
            size="small"
            sx={{
              bgcolor: isMultiComposeMode ? 'rgba(59,130,246,0.2)' : isImg2ImgMode ? 'rgba(236,72,153,0.2)' : `${themeConfig.accentColor}20`,
              color: isMultiComposeMode ? '#60a5fa' : isImg2ImgMode ? '#f9a8d4' : themeConfig.accentColor,
              fontWeight: 600,
              fontSize: '0.7rem',
              border: `1px solid ${isMultiComposeMode ? 'rgba(59,130,246,0.4)' : isImg2ImgMode ? 'rgba(236,72,153,0.4)' : `${themeConfig.accentColor}40`}`,
            }}
          />
        </Box>
        <Box className="flex items-center gap-3">
          {/* 多轮调用开关 */}
          <Tooltip title={enableMultiRound ? '当前：多轮调用模式' : '当前：单轮调用模式'}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Typography variant="caption" sx={{ color: themeConfig.textSecondary, fontSize: '0.75rem', fontWeight: 500 }}>
                多轮
              </Typography>
              <Switch
                checked={enableMultiRound}
                onChange={(e) => setEnableMultiRound(e.target.checked)}
                size="small"
                disabled={isGenerating}
                sx={{
                  '& .MuiSwitch-track': {
                    bgcolor: enableMultiRound ? `${themeConfig.accentColor}40` : `${themeConfig.textSecondary}30`,
                  },
                  '& .MuiSwitch-thumb': {
                    bgcolor: enableMultiRound ? themeConfig.accentColor : themeConfig.textSecondary,
                    width: 14,
                    height: 14,
                  },
                  '& .MuiSwitch-switchBase.Mui-checked': {
                    color: themeConfig.accentColor,
                  },
                }}
              />
            </Box>
          </Tooltip>
          
          {/* 模型选择下拉框 */}
          <Select
            value={selectedModelForMultiRound}
            onChange={(e) => setSelectedModelForMultiRound(e.target.value)}
            disabled={!enableMultiRound || isGenerating}
            size="small"
            sx={{
              width: 120,
              bgcolor: themeConfig.bgInput,
              color: themeConfig.textPrimary,
              borderRadius: 1,
              border: `1px solid ${themeConfig.borderColor}`,
              fontSize: '0.75rem',
              '& .MuiOutlinedInput-notchedOutline': {
                border: 'none',
              },
              '&:hover': {
                borderColor: themeConfig.accentColor,
              },
              '&.Mui-disabled': {
                opacity: 0.5,
              },
            }}
          >
            <MenuItem value="auto">Agent 自主</MenuItem>
            {availableModels.map((model) => (
              <MenuItem key={model.id} value={model.id}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <Box
                    sx={{
                      width: 8,
                      height: 8,
                      borderRadius: '50%',
                      bgcolor: model.color,
                    }}
                  />
                  {model.name}
                </Box>
              </MenuItem>
            ))}
          </Select>
          <Tooltip title="清空对话">
            <IconButton onClick={handleClear} sx={{ color: themeConfig.textSecondary, '&:hover': { color: themeConfig.textPrimary } }}>
              <DeleteOutlineIcon />
            </IconButton>
          </Tooltip>
        </Box>
      </Box>

      {/* 设置面板 */}
      <SettingsPanel />

      {/* 参考图上传 */}
      <Box sx={{ px: 2, py: 1 }}>
        <ReferenceImageInput />
      </Box>

      {/* 消息列表 */}
      <Box
        sx={{
          flex: 1,
          overflow: 'auto',
          p: 2,
          display: 'flex',
          flexDirection: 'column',
          gap: 2,
        }}
      >
        {messages.map((message) => (
          <MessageBubble key={message.id} message={message} themeConfig={themeConfig} />
        ))}
        <div ref={messagesEndRef} />
      </Box>

      {/* 输入区域 */}
      <Box
        sx={{
          p: 2,
          borderTop: `1px solid ${themeConfig.borderColor}`,
          bgcolor: themeConfig.bgPrimary,
        }}
      >
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-end' }}>
          <TextField
            fullWidth
            multiline
            maxRows={4}
            ref={inputRef}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder={isMultiComposeMode ? '描述如何合成这些图片...' : isImg2ImgMode ? '描述您想要基于参考图生成的效果...' : '描述您想要生成的图片...'}
            disabled={isGenerating}
            sx={{
              '& .MuiOutlinedInput-root': {
                bgcolor: themeConfig.bgInput,
                borderRadius: 2,
                color: themeConfig.textPrimary,
                border: `1px solid ${themeConfig.borderColor}`,
                '& fieldset': {
                  borderColor: 'transparent',
                },
                '&:hover fieldset': {
                  borderColor: `${themeConfig.accentColor}50`,
                },
                '&.Mui-focused fieldset': {
                  borderColor: themeConfig.accentColor,
                },
              },
              '& .MuiInputBase-input::placeholder': {
                color: themeConfig.textSecondary,
                opacity: 1,
              },
            }}
          />
          <IconButton
            onClick={handleSend}
            disabled={!inputValue.trim() || isGenerating}
            sx={{
              bgcolor: inputValue.trim()
                ? themeConfig.accentColor
                : `${themeConfig.accentColor}10`,
              color: inputValue.trim() ? '#fff' : themeConfig.textSecondary,
              '&:hover': {
                bgcolor: inputValue.trim()
                  ? themeConfig.accentColor
                  : `${themeConfig.accentColor}20`,
              },
              '&.Mui-disabled': {
                bgcolor: `${themeConfig.accentColor}10`,
                color: themeConfig.textSecondary,
              },
            }}
          >
            {isGenerating ? <CircularProgress size={24} color="inherit" /> : <SendIcon />}
          </IconButton>
        </Box>
      </Box>
    </Box>
  );
}

/** 消息气泡组件 */
function MessageBubble({ message, themeConfig }: { message: any; themeConfig: any }) {
  const isUser = message.type === 'user';
  const isAgent = message.type === 'agent-text';
  const isError = message.type === 'agent-error';
  const isDecision = message.type === 'agent-decision';
  const isImage = message.type === 'agent-image';

  // 用户消息
  if (isUser) {
    return (
      <Box
        sx={{
          alignSelf: 'flex-end',
          bgcolor: themeConfig.userBubble,
          color: '#fff',
          px: 2,
          py: 1.5,
          borderRadius: 2,
          maxWidth: '70%',
          wordBreak: 'break-word',
        }}
      >
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
          {message.content}
        </Typography>
        {message.referenceImageUrl && (
          <Box sx={{ mt: 1, borderRadius: 1, overflow: 'hidden' }}>
            <img src={message.referenceImageUrl} alt="参考图" style={{ maxWidth: '100%', maxHeight: 200 }} />
          </Box>
        )}
      </Box>
    );
  }

  // Agent 文本消息
  if (isAgent) {
    return (
      <Box
        sx={{
          alignSelf: 'flex-start',
          bgcolor: themeConfig.agentBubble,
          color: themeConfig.textPrimary,
          px: 2,
          py: 1.5,
          borderRadius: 2,
          maxWidth: '70%',
          wordBreak: 'break-word',
        }}
      >
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
          {message.content}
        </Typography>
      </Box>
    );
  }

  // Agent 决策消息
  if (isDecision) {
    return (
      <Box
        sx={{
          alignSelf: 'flex-start',
          bgcolor: `${themeConfig.accentColor}10`,
          color: themeConfig.accentColor,
          px: 2,
          py: 1.5,
          borderRadius: 2,
          border: `1px solid ${themeConfig.accentColor}40`,
          maxWidth: '80%',
          wordBreak: 'break-word',
        }}
      >
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
          {message.content}
        </Typography>
      </Box>
    );
  }

  // 错误消息
  if (isError) {
    return (
      <Box
        sx={{
          alignSelf: 'flex-start',
          bgcolor: 'rgba(239,68,68,0.1)',
          color: '#fca5a5',
          px: 2,
          py: 1.5,
          borderRadius: 2,
          border: '1px solid rgba(239,68,68,0.3)',
          maxWidth: '70%',
          wordBreak: 'break-word',
        }}
      >
        <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
          {message.content}
        </Typography>
      </Box>
    );
  }

  // 图片消息
  if (isImage) {
    return (
      <Box
        sx={{
          alignSelf: 'flex-start',
          maxWidth: '80%',
        }}
      >
        <Typography variant="body2" sx={{ color: themeConfig.accentColor, mb: 1 }}>
          {message.content}
        </Typography>
        {message.modelId && (
          <Chip
            label={message.modelId}
            size="small"
            sx={{
              bgcolor: `${themeConfig.accentColor}20`,
              color: themeConfig.accentColor,
              fontSize: '0.7rem',
              mb: 1,
            }}
          />
        )}
        <Box
          sx={{
            borderRadius: 2,
            overflow: 'hidden',
            border: `1px solid ${themeConfig.borderColor}`,
          }}
        >
          <img
            src={message.imageUrl}
            alt="Generated"
            style={{
              maxWidth: '100%',
              display: 'block',
              cursor: 'pointer',
            }}
            onClick={() => window.open(message.imageUrl, '_blank')}
          />
        </Box>
        {message.prompt && (
          <Typography variant="caption" sx={{ color: themeConfig.textSecondary, mt: 0.5, display: 'block' }}>
            Prompt: {message.prompt}
          </Typography>
        )}
      </Box>
    );
  }

  return null;
}
