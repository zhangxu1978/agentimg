import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Box,
  TextField,
  IconButton,
  Typography,
  CircularProgress,
  Chip,
  Tooltip,
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import { useChatStore } from '../store/chatStore';
import { createLLMAgent } from '../llm/agent';
import { ReferenceImageInput } from './ReferenceImageInput';
import { SettingsPanel } from './SettingsPanel';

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
  } = useChatStore();
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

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
        decision: decision,
      });

      // 添加图片消息
      if (result) {
        useChatStore.getState().addMessage({
          id: `image_${Date.now()}`,
          type: 'agent-image',
          content: `✅ 图片生成成功！`,
          timestamp: Date.now(),
          modelId: result.model,
          prompt: decision.parameters.prompt,
          size: decision.parameters.size,
          imageUrl: result.url,
        });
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
  }, [inputValue, isGenerating, llmConfig, referenceImageUrls, currentReferenceImageUrl, clearReferenceImages, setIsGenerating]);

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
        bgcolor: '#0f172a',
        color: '#e2e8f0',
      }}
    >
      {/* 顶部栏 */}
      <Box
        sx={{
          p: 2,
          borderBottom: '1px solid rgba(255,255,255,0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Box className="flex items-center gap-2">
          <AutoAwesomeIcon sx={{ color: '#7c3aed', fontSize: 28 }} />
          <Typography variant="h6" sx={{ color: '#e2e8f0', fontWeight: 700, letterSpacing: 1 }}>
            AI 图像工坊
          </Typography>
          {/* 模式指示 */}
          <Chip
            label={isMultiComposeMode ? '多图合成' : isImg2ImgMode ? '图生图' : '文生图'}
            size="small"
            sx={{
              bgcolor: isMultiComposeMode ? 'rgba(59,130,246,0.2)' : isImg2ImgMode ? 'rgba(236,72,153,0.2)' : 'rgba(124,58,237,0.2)',
              color: isMultiComposeMode ? '#60a5fa' : isImg2ImgMode ? '#f9a8d4' : '#c4b5fd',
              fontWeight: 600,
              fontSize: '0.7rem',
              border: `1px solid ${isMultiComposeMode ? 'rgba(59,130,246,0.4)' : isImg2ImgMode ? 'rgba(236,72,153,0.4)' : 'rgba(124,58,237,0.4)'}`,
            }}
          />
        </Box>
        <Tooltip title="清空对话">
          <IconButton onClick={handleClear} sx={{ color: '#64748b', '&:hover': { color: '#94a3b8' } }}>
            <DeleteOutlineIcon />
          </IconButton>
        </Tooltip>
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
          <MessageBubble key={message.id} message={message} />
        ))}
        <div ref={messagesEndRef} />
      </Box>

      {/* 输入区域 */}
      <Box
        sx={{
          p: 2,
          borderTop: '1px solid rgba(255,255,255,0.1)',
          bgcolor: 'rgba(15,23,42,0.95)',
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
                bgcolor: 'rgba(255,255,255,0.04)',
                borderRadius: 2,
                color: '#e2e8f0',
                '& fieldset': {
                  borderColor: 'rgba(255,255,255,0.1)',
                },
                '&:hover fieldset': {
                  borderColor: 'rgba(124,58,237,0.5)',
                },
                '&.Mui-focused fieldset': {
                  borderColor: '#7c3aed',
                },
              },
              '& .MuiInputBase-input::placeholder': {
                color: '#64748b',
                opacity: 1,
              },
            }}
          />
          <IconButton
            onClick={handleSend}
            disabled={!inputValue.trim() || isGenerating}
            sx={{
              bgcolor: inputValue.trim()
                ? '#7c3aed'
                : 'rgba(255,255,255,0.05)',
              color: inputValue.trim() ? '#fff' : '#64748b',
              '&:hover': {
                bgcolor: inputValue.trim()
                  ? '#6d28d9'
                  : 'rgba(255,255,255,0.08)',
              },
              '&.Mui-disabled': {
                bgcolor: 'rgba(255,255,255,0.05)',
                color: '#64748b',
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
function MessageBubble({ message }: { message: any }) {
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
          bgcolor: '#7c3aed',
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
          bgcolor: 'rgba(255,255,255,0.05)',
          color: '#e2e8f0',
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
          bgcolor: 'rgba(124,58,237,0.1)',
          color: '#c4b5fd',
          px: 2,
          py: 1.5,
          borderRadius: 2,
          border: '1px solid rgba(124,58,237,0.3)',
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
        <Typography variant="body2" sx={{ color: '#c4b5fd', mb: 1 }}>
          {message.content}
        </Typography>
        {message.modelId && (
          <Chip
            label={message.modelId}
            size="small"
            sx={{
              bgcolor: 'rgba(124,58,237,0.2)',
              color: '#c4b5fd',
              fontSize: '0.7rem',
              mb: 1,
            }}
          />
        )}
        <Box
          sx={{
            borderRadius: 2,
            overflow: 'hidden',
            border: '1px solid rgba(255,255,255,0.1)',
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
          <Typography variant="caption" sx={{ color: '#64748b', mt: 0.5, display: 'block' }}>
            Prompt: {message.prompt}
          </Typography>
        )}
      </Box>
    );
  }

  return null;
}
