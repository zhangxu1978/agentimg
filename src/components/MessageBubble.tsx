import React, { useState } from 'react';
import { Box, Typography, IconButton, Tooltip } from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import RefreshIcon from '@mui/icons-material/Refresh';
import ZoomInIcon from '@mui/icons-material/ZoomIn';
import ImageIcon from '@mui/icons-material/Image';
import type { ChatMessage } from '../types';
import { useChatStore } from '../store/chatStore';
import { formatTimestamp, downloadImage } from '../utils';
import { agent } from '../agent/agent';
import { ImageViewer } from './ImageViewer';

interface MessageBubbleProps {
  message: ChatMessage;
}

export function MessageBubble({ message }: MessageBubbleProps): React.ReactElement | null {
  const { isGenerating, setIsGenerating, addReferenceImageUrl } = useChatStore();
  const [viewerOpen, setViewerOpen] = useState(false);

  /** 处理重新生成 */
  const handleRegenerate = async () => {
    if (!message.prompt || isGenerating) return;
    setIsGenerating(true);
    try {
      await agent.handleUserInput('重新生成');
    } finally {
      setIsGenerating(false);
    }
  };

  /** 处理下载 */
  const handleDownload = () => {
    if (message.imageUrl) {
      downloadImage(message.imageUrl);
    }
  };

  /** 处理放大查看 */
  const handleZoom = () => {
    if (message.imageUrl) {
      setViewerOpen(true);
    }
  };

  /** 处理添加到参考图 */
  const handleAddToReference = () => {
    if (message.imageUrl) {
      addReferenceImageUrl(message.imageUrl);
    }
  };

  // 用户消息
  if (message.type === 'user') {
    return (
      <Box className="flex justify-end mb-3">
        <Box
          className="max-w-[70%] px-4 py-2.5 rounded-2xl rounded-tr-sm"
          sx={{ bgcolor: '#4361ee' }}
        >
          <Typography variant="body1" sx={{ color: '#fff', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            {message.content}
          </Typography>
          {/* 参考图缩略图 */}
          {message.referenceImageUrl && (
            <Box
              className="mt-2 rounded-lg overflow-hidden"
              sx={{
                border: '1px solid rgba(255,255,255,0.3)',
                maxWidth: 200,
              }}
            >
              <img
                src={message.referenceImageUrl}
                alt="参考图"
                className="w-full"
                style={{ display: 'block', maxHeight: 120, objectFit: 'cover' }}
              />
            </Box>
          )}
          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.6)', mt: 0.5, display: 'block', textAlign: 'right' }}>
            {formatTimestamp(message.timestamp)}
          </Typography>
        </Box>
      </Box>
    );
  }

  // Agent 文字消息
  if (message.type === 'agent-text') {
    return (
      <Box className="flex justify-start mb-3">
        <Box
          className="max-w-[70%] px-4 py-2.5 rounded-2xl rounded-tl-sm"
          sx={{ bgcolor: 'rgba(255,255,255,0.08)' }}
        >
          <Typography variant="body1" sx={{ color: '#e2e8f0', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            {message.content}
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748b', mt: 0.5, display: 'block' }}>
            {formatTimestamp(message.timestamp)}
          </Typography>
        </Box>
      </Box>
    );
  }

  // Agent 错误消息
  if (message.type === 'agent-error') {
    return (
      <Box className="flex justify-start mb-3">
        <Box
          className="max-w-[70%] px-4 py-2.5 rounded-2xl rounded-tl-sm"
          sx={{ bgcolor: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)' }}
        >
          <Typography variant="body1" sx={{ color: '#fca5a5', whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
            {message.content}
          </Typography>
          <Typography variant="caption" sx={{ color: '#64748b', mt: 0.5, display: 'block' }}>
            {formatTimestamp(message.timestamp)}
          </Typography>
        </Box>
      </Box>
    );
  }

  // Agent 图片消息
  if (message.type === 'agent-image' && message.imageUrl) {
    return (
      <Box className="flex justify-start mb-3">
        <Box
          className="max-w-[80%] rounded-2xl rounded-tl-sm overflow-hidden"
          sx={{ bgcolor: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.08)' }}
        >
          {/* 图片 */}
          <Box
            className="relative cursor-pointer group"
            onClick={handleZoom}
          >
            <img
              src={message.imageUrl}
              alt={message.prompt || 'AI 生成图片'}
              className="w-full max-h-[400px] object-cover"
              style={{ display: 'block' }}
              loading="lazy"
            />
            {/* 放大提示 */}
            <Box
              className="absolute inset-0 flex items-center justify-center bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all"
            >
              <ZoomInIcon
                sx={{
                  color: '#fff',
                  fontSize: 40,
                  opacity: 0,
                  transition: 'opacity 0.2s',
                  '.group:hover &': { opacity: 1 },
                }}
              />
            </Box>
          </Box>

          {/* 图片信息 */}
          <Box className="px-3 py-2">
            <Typography variant="body2" sx={{ color: '#e2e8f0', mb: 0.5 }}>
              {message.content}
            </Typography>
            {message.prompt && (
              <Typography variant="caption" sx={{ color: '#94a3b8', display: 'block', mb: 0.5 }}>
                Prompt: {message.prompt.length > 80 ? message.prompt.substring(0, 80) + '...' : message.prompt}
              </Typography>
            )}
            <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mb: 1 }}>
              {formatTimestamp(message.timestamp)}
              {message.modelId && ` · ${message.modelId}`}
            </Typography>

            {/* 操作按钮 */}
            <Box className="flex items-center gap-1">
              <Tooltip title="下载图片">
                <IconButton
                  size="small"
                  onClick={handleDownload}
                  sx={{
                    color: '#94a3b8',
                    '&:hover': { color: '#7c3aed', bgcolor: 'rgba(124,58,237,0.15)' },
                  }}
                >
                  <DownloadIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="添加到参考图">
                <IconButton
                  size="small"
                  onClick={handleAddToReference}
                  sx={{
                    color: '#94a3b8',
                    '&:hover': { color: '#ec4899', bgcolor: 'rgba(236,72,153,0.15)' },
                  }}
                >
                  <ImageIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="重新生成">
                <IconButton
                  size="small"
                  onClick={handleRegenerate}
                  sx={{
                    color: '#94a3b8',
                    '&:hover': { color: '#7c3aed', bgcolor: 'rgba(124,58,237,0.15)' },
                  }}
                >
                  <RefreshIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>
          <ImageViewer message={message} open={viewerOpen} onClose={() => setViewerOpen(false)} />
        </Box>
      </Box>
    );
  }

  return null;
}
