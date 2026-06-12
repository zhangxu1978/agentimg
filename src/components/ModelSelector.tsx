import React from 'react';
import { Box, Typography, List, ListItemButton, ListItemIcon, ListItemText, Chip, Divider } from '@mui/material';
import { modelRegistry } from '../models/registry';
import { useChatStore } from '../store/chatStore';
import { ApiKeyInput } from './ApiKeyInput';

export function ModelSelector(): React.ReactElement {
  const { selectedModelId, setSelectedModelId } = useChatStore();
  const tools = modelRegistry.getAllTools();

  return (
    <Box
      className="h-full flex flex-col"
      sx={{
        bgcolor: '#16213e',
        borderRight: '1px solid rgba(255,255,255,0.08)',
        width: 240,
        minWidth: 240,
      }}
    >
      {/* 面板标题 */}
      <Box className="px-4 py-3">
        <Typography
          variant="subtitle2"
          sx={{ color: '#94a3b8', fontWeight: 600, letterSpacing: 1, textTransform: 'uppercase' }}
        >
          可用模型
        </Typography>
      </Box>

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)' }} />

      {/* 模型列表 */}
      <List className="flex-1 overflow-y-auto py-1" disablePadding>
        {tools.map((tool) => {
          const isSelected = tool.id === selectedModelId;
          return (
            <ListItemButton
              key={tool.id}
              selected={isSelected}
              onClick={() => setSelectedModelId(tool.id)}
              sx={{
                mx: 1,
                my: 0.5,
                borderRadius: 2,
                bgcolor: isSelected ? 'rgba(124,58,237,0.2)' : 'transparent',
                border: isSelected ? '1px solid rgba(124,58,237,0.4)' : '1px solid transparent',
                '&:hover': {
                  bgcolor: isSelected ? 'rgba(124,58,237,0.25)' : 'rgba(255,255,255,0.04)',
                },
                '&.Mui-selected': {
                  bgcolor: 'rgba(124,58,237,0.2)',
                },
              }}
            >
              <ListItemIcon sx={{ minWidth: 36 }}>
                <Box
                  className="w-4 h-4 rounded-full"
                  sx={{ bgcolor: tool.color || '#4361ee' }}
                />
              </ListItemIcon>
              <ListItemText
                primary={
                  <Typography variant="body2" sx={{ color: isSelected ? '#c4b5fd' : '#e2e8f0', fontWeight: isSelected ? 600 : 400 }}>
                    {tool.name}
                  </Typography>
                }
                secondary={
                  <Typography variant="caption" sx={{ color: '#64748b', display: 'block', mt: 0.25 }}>
                    {tool.description}
                  </Typography>
                }
              />
            </ListItemButton>
          );
        })}
      </List>

      {/* 支持的尺寸 */}
      {(() => {
        const selectedTool = modelRegistry.getTool(selectedModelId);
        if (!selectedTool) return null;
        return (
          <Box className="px-4 py-2">
            <Typography variant="caption" sx={{ color: '#64748b', mb: 0.5, display: 'block' }}>
              支持尺寸
            </Typography>
            <Box className="flex flex-wrap gap-1">
              {selectedTool.supportedSizes.map((size) => (
                <Chip
                  key={size}
                  label={size}
                  size="small"
                  variant="outlined"
                  sx={{
                    borderColor: 'rgba(255,255,255,0.15)',
                    color: '#94a3b8',
                    fontSize: '0.65rem',
                    height: 22,
                  }}
                />
              ))}
            </Box>
          </Box>
        );
      })()}

      <Divider sx={{ borderColor: 'rgba(255,255,255,0.06)' }} />

      {/* API Key 输入 */}
      <Box className="px-4 py-3">
        <ApiKeyInput />
      </Box>
    </Box>
  );
}
