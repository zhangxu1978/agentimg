import React, { useState } from 'react';
import {
  Box,
  Typography,
  IconButton,
  Collapse,
  Divider,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import { ApiKeyInput } from './ApiKeyInput';
import { LLMSelector } from './LLMSelector';
import { useChatStore, themeConfigs, type ThemeType } from '../store/chatStore';

/** 设置面板组件 */
export function SettingsPanel(): React.ReactElement {
  const [isOpen, setIsOpen] = useState(false);
  const { theme, themeConfig, setTheme } = useChatStore();

  return (
    <Box
      sx={{
        px: 2,
        py: 1,
        borderBottom: `1px solid ${themeConfig.borderColor}`,
        bgcolor: isOpen ? `${themeConfig.accentColor}10` : 'transparent',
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
          <SettingsIcon sx={{ color: themeConfig.textSecondary, fontSize: 20 }} />
          <Typography variant="caption" sx={{ color: themeConfig.textSecondary }}>
            设置
          </Typography>
        </Box>
        <IconButton size="small" sx={{ color: themeConfig.textSecondary }}>
          {isOpen ? <ExpandLessIcon /> : <ExpandMoreIcon />}
        </IconButton>
      </Box>

      {/* 设置内容 */}
      <Collapse in={isOpen}>
        <Box sx={{ pt: 2, pb: 1 }}>
          {/* 主题选择 */}
          <Box sx={{ mb: 2 }}>
            <Typography variant="caption" sx={{ color: themeConfig.textSecondary, display: 'block', mb: 1 }}>
              主题风格
            </Typography>
            <FormControl fullWidth size="small">
              <Select
                value={theme}
                onChange={(e) => setTheme(e.target.value as ThemeType)}
                sx={{
                  bgcolor: themeConfig.bgInput,
                  color: themeConfig.textPrimary,
                  borderRadius: 1,
                  border: `1px solid ${themeConfig.borderColor}`,
                  '& .MuiOutlinedInput-notchedOutline': {
                    border: 'none',
                  },
                  '&:hover': {
                    borderColor: themeConfig.accentColor,
                  },
                }}
              >
                {Object.values(themeConfigs).map((t) => (
                  <MenuItem key={t.id} value={t.id}>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Box
                        sx={{
                          width: 12,
                          height: 12,
                          borderRadius: '50%',
                          bgcolor: t.bgPrimary,
                          border: '1px solid rgba(0,0,0,0.2)',
                        }}
                      />
                      {t.name}
                    </Box>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          <Divider sx={{ my: 2, borderColor: themeConfig.borderColor }} />

          {/* LLM 选择 */}
          <Box sx={{ mb: 2 }}>
            <LLMSelector />
          </Box>

          <Divider sx={{ my: 2, borderColor: themeConfig.borderColor }} />

          {/* API Keys */}
          <ApiKeyInput />

          {/* 说明 */}
          <Box sx={{ mt: 2 }}>
            <Typography variant="caption" sx={{ color: themeConfig.textSecondary, fontSize: '0.65rem', lineHeight: 1.5, display: 'block' }}>
              💡 LLM API Key 用于理解您的需求并选择合适的生图模型<br />
              💡 MiniMax API Key 用于调用 MiniMax Image 01（默认推荐）<br />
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
