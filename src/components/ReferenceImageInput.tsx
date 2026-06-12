import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Box, IconButton, Typography, Tooltip } from '@mui/material';
import ImageIcon from '@mui/icons-material/Image';
import CloseIcon from '@mui/icons-material/Close';
import AddPhotoAlternateIcon from '@mui/icons-material/AddPhotoAlternate';
import { useChatStore } from '../store/chatStore';

/**
 * 参考图上传组件
 *
 * 功能：
 * - 支持上传多个参考图（用于多图合成）
 * - Ctrl+V 粘贴图片
 * - 显示缩略图预览列表 + 删除按钮
 * - 将本地图片转为 Base64 Data URI 格式存储到 store
 */
export function ReferenceImageInput(): React.ReactElement | null {
  const { referenceImageUrls, currentReferenceImageUrl, addReferenceImageUrl, removeReferenceImageUrl, clearReferenceImages, setCurrentReferenceImageUrl } = useChatStore();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 合并显示的参考图列表
  const displayUrls = referenceImageUrls.length > 0 ? referenceImageUrls : currentReferenceImageUrl ? [currentReferenceImageUrl] : [];

  /** 将文件转为 Base64 Data URI */
  const fileToDataUri = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Failed to convert file to Data URI'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });
  }, []);

  /** 处理文件选择 */
  const handleFileSelect = useCallback(
    async (file: File) => {
      if (!file.type.startsWith('image/')) {
        console.warn('Selected file is not an image:', file.type);
        return;
      }
      try {
        const dataUri = await fileToDataUri(file);
        // 添加到参考图列表
        addReferenceImageUrl(dataUri);
      } catch (error) {
        console.error('Failed to process image file:', error);
      }
    },
    [fileToDataUri, addReferenceImageUrl]
  );

  /** 处理 input file change */
  const handleInputChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = e.target.files;
      if (files) {
        // 支持多选
        Array.from(files).forEach((file) => handleFileSelect(file));
      }
      // 重置 input 以允许选择相同文件
      e.target.value = '';
    },
    [handleFileSelect]
  );

  /** 处理粘贴事件 */
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) {
            handleFileSelect(file);
          }
          break;
        }
      }
    };

    document.addEventListener('paste', handlePaste);
    return () => {
      document.removeEventListener('paste', handlePaste);
    };
  }, [handleFileSelect]);

  /** 处理删除单个图片 */
  const handleRemove = useCallback((url: string) => {
    removeReferenceImageUrl(url);
  }, [removeReferenceImageUrl]);

  /** 处理清除所有图片 */
  const handleClearAll = useCallback(() => {
    clearReferenceImages();
  }, [clearReferenceImages]);

  /** 点击上传按钮 */
  const handleUploadClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  // 判断模式
  const isMultiComposeMode = displayUrls.length > 1;
  const isImg2ImgMode = displayUrls.length === 1;

  // 如果有参考图，显示预览列表
  if (displayUrls.length > 0) {
    return (
      <Box
        className="flex flex-col gap-2 mb-2 px-2 py-1.5 rounded-lg"
        sx={{
          bgcolor: isMultiComposeMode ? 'rgba(59,130,246,0.1)' : 'rgba(236,72,153,0.1)',
          border: `1px solid ${isMultiComposeMode ? 'rgba(59,130,246,0.3)' : 'rgba(236,72,153,0.3)'}`,
        }}
      >
        {/* 标题行 */}
        <Box className="flex items-center justify-between">
          <Box className="flex items-center gap-2">
            <ImageIcon sx={{ color: isMultiComposeMode ? '#3b82f6' : '#ec4899', fontSize: 18 }} />
            <Typography variant="caption" sx={{ color: isMultiComposeMode ? '#60a5fa' : '#f9a8d4', flexShrink: 0 }}>
              {isMultiComposeMode ? `多图合成 (${displayUrls.length}张)` : '参考图:'}
            </Typography>
          </Box>
          <Tooltip title="清除所有参考图">
            <IconButton
              size="small"
              onClick={handleClearAll}
              sx={{
                color: isMultiComposeMode ? '#60a5fa' : '#f9a8d4',
                '&:hover': { color: '#fff', bgcolor: isMultiComposeMode ? 'rgba(59,130,246,0.2)' : 'rgba(236,72,153,0.2)' },
              }}
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>

        {/* 图片列表 */}
        <Box className="flex gap-2 overflow-x-auto">
          {displayUrls.map((url, index) => (
            <Box
              key={url}
              className="relative flex-shrink-0"
              sx={{
                width: 48,
                height: 48,
                borderRadius: 1,
                overflow: 'hidden',
                border: '1px solid rgba(255,255,255,0.15)',
              }}
            >
              <img
                src={url}
                alt={`参考图 ${index + 1}`}
                className="w-full h-full object-cover"
                style={{ display: 'block' }}
              />
              <Tooltip title="删除此图片">
                <IconButton
                  size="small"
                  onClick={() => handleRemove(url)}
                  sx={{
                    position: 'absolute',
                    top: 0,
                    right: 0,
                    color: '#fff',
                    bgcolor: 'rgba(0,0,0,0.5)',
                    width: 20,
                    height: 20,
                    '&:hover': { bgcolor: 'rgba(239,68,68,0.8)' },
                  }}
                >
                  <CloseIcon sx={{ fontSize: 14 }} />
                </IconButton>
              </Tooltip>
            </Box>
          ))}
          {/* 添加更多图片按钮 */}
          <Tooltip title="添加更多参考图">
            <IconButton
              size="small"
              onClick={handleUploadClick}
              sx={{
                width: 48,
                height: 48,
                border: '1px dashed rgba(255,255,255,0.3)',
                borderRadius: 1,
                color: '#94a3b8',
                '&:hover': {
                  color: isMultiComposeMode ? '#3b82f6' : '#ec4899',
                  borderColor: isMultiComposeMode ? '#3b82f6' : '#ec4899',
                  bgcolor: isMultiComposeMode ? 'rgba(59,130,246,0.1)' : 'rgba(236,72,153,0.1)',
                },
              }}
            >
              <AddPhotoAlternateIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </Box>

        {/* 提示文字 */}
        <Typography
          variant="caption"
          sx={{
            color: '#94a3b8',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}
        >
          {isMultiComposeMode ? '描述如何合成这些图片' : '图生图模式 — 描述想要基于参考图生成的效果'}
        </Typography>
      </Box>
    );
  }

  // 无参考图时，显示上传按钮
  return (
    <Box className="flex items-center gap-2 mb-2">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={handleInputChange}
      />
      <Tooltip title="上传参考图（支持多选）">
        <IconButton
          size="small"
          onClick={handleUploadClick}
          sx={{
            color: '#94a3b8',
            border: '1px dashed rgba(255,255,255,0.2)',
            borderRadius: 1,
            '&:hover': {
              color: '#ec4899',
              borderColor: '#ec4899',
              bgcolor: 'rgba(236,72,153,0.1)',
            },
          }}
        >
          <AddPhotoAlternateIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Typography variant="caption" sx={{ color: '#64748b' }}>
        上传或 Ctrl+V 粘贴参考图（支持多张）
      </Typography>
    </Box>
  );
}