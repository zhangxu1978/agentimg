import React, { useState } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Collapse,
  Divider,
} from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import { ApiKeyInput } from './ApiKeyInput';
import { LLMSelector } from './LLMSelector';

/** 设置面板组件 */
export function SettingsPanel(): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Box
      sx={{
        px: 2,
        py: 1,
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        bgcolor: isOpen ? 'rgba(124,58,237,0.05)' : 'transparent',
      }}
    >
      {/* 标题栏 */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          cursor: 'pointer',
        }}
        onClick={() => setIsOpen(!isOpen)}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
          <SettingsIcon sx={{ color: '#64748b', fontSize: 20 }} />
          <Typography variant="caption" sx={{ color: '#64748b' }}>
            设置
          </Typography>
        </Box>
        <IconButton size="small" sx={{ color: '#64748b' }}>
          {isOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
        </IconButton>
      </Box>

      {/* 设置内容 */}
      <Collapse in={isOpen}>
        <Box sx={{ pt: 2, pb: 1 }}>
          {/* LLM 选择 */}
          <Box sx={{ mb: 2 }}>
            <LLMSelector />
          </Box>

          <Divider sx={{ my: 2, borderColor: 'rgba(255,255,255,0.1)' }} />

          {/* API Keys */}
          <ApiKeyInput />

          {/* 说明 */}
          <Box sx={{ mt: 2 }}>
            <Typography variant="caption" sx={{ color: '#475569', fontSize: '0.65rem', lineHeight: 1.5, display: 'block' }}>
              💡 LLM API Key 用于理解您的需求并选择合适的生图模型<br />
              💡 Agnes API Key 用于调用 Agnes 系列模型<br />
              💡 SenseNova API Key 用于调用 SenseNova 系列模型<br />
              💡 上传参考图可进入图生图或多图合成模式
            </Typography>
          </Box>
        </Box>
      </Collapse>
    </Box>
  );
}
