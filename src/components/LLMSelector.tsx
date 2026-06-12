import React, { useState, useEffect } from 'react';
import { Box, FormControl, InputLabel, Select, MenuItem, Typography } from '@mui/material';
import { useChatStore } from '../store/chatStore';
import { LLM_PROVIDERS } from '../config/llm';
import type { LLMProvider } from '../config/llm';

/** LLM 选择器组件 */
export function LLMSelector(): React.ReactElement {
  const { llmProvider, setLLMProvider, themeConfig } = useChatStore();
  const [selectedProvider, setSelectedProvider] = useState<LLMProvider>(llmProvider);

  useEffect(() => {
    setSelectedProvider(llmProvider);
  }, [llmProvider]);

  const handleChange = (event: any) => {
    const provider = event.target.value as LLMProvider;
    setSelectedProvider(provider);
    setLLMProvider(provider);
  };

  return (
    <Box>
      <Typography variant="caption" sx={{ color: themeConfig.textSecondary, mb: 1, display: 'block' }}>
        选择 LLM
      </Typography>
      <FormControl fullWidth size="small">
        <Select
          value={selectedProvider}
          onChange={handleChange}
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
            '& .MuiSvgIcon-root': {
              color: themeConfig.textSecondary,
            },
          }}
        >
          {Object.entries(LLM_PROVIDERS).map(([key, config]) => (
            <MenuItem key={key} value={key} sx={{ color: themeConfig.textPrimary, bgcolor: themeConfig.bgSecondary }}>
              {config.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  );
}