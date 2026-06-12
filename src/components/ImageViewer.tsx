import React, { useState, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  IconButton,
  Box,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DownloadIcon from '@mui/icons-material/Download';
import type { ChatMessage } from '../types';
import { downloadImage } from '../utils';

interface ImageViewerProps {
  message: ChatMessage;
  open: boolean;
  onClose: () => void;
}

/** 图片全屏查看器 */
export function ImageViewer({ message, open, onClose }: ImageViewerProps): React.ReactElement {
  const [isLoading, setIsLoading] = useState(true);

  const handleDownload = useCallback(() => {
    if (message.imageUrl) {
      downloadImage(message.imageUrl);
    }
  }, [message.imageUrl]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      PaperProps={{
        sx: {
          bgcolor: '#0f0f1a',
          borderRadius: 3,
          overflow: 'hidden',
          position: 'relative',
        },
      }}
    >
      {/* 顶部工具栏 */}
      <Box
        className="flex items-center justify-between px-4 py-2"
        sx={{ bgcolor: 'rgba(0,0,0,0.5)', position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10 }}
      >
        <Typography variant="body2" sx={{ color: '#e2e8f0' }}>
          {message.prompt || 'AI 生成图片'}
        </Typography>
        <Box className="flex items-center gap-1">
          <IconButton onClick={handleDownload} sx={{ color: '#94a3b8' }}>
            <DownloadIcon />
          </IconButton>
          <IconButton onClick={onClose} sx={{ color: '#94a3b8' }}>
            <CloseIcon />
          </IconButton>
        </Box>
      </Box>

      {/* 图片内容 */}
      <DialogContent sx={{ p: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 400 }}>
        {isLoading && (
          <Typography variant="body2" sx={{ color: '#94a3b8' }}>
            加载中...
          </Typography>
        )}
        {message.imageUrl && (
          <img
            src={message.imageUrl}
            alt={message.prompt || 'AI 生成图片'}
            className="max-w-full max-h-[80vh] object-contain"
            onLoad={() => setIsLoading(false)}
            style={{ display: isLoading ? 'none' : 'block' }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
