import React, { useState, useEffect } from 'react';
import { Box, FormControl, InputLabel, Select, MenuItem, Typography } from '@mui/material';
import { useChatStore } from '../store/chatStore';
import { LLM_PROVIDERS } from '../config/llm';
import type { LLMProvider } from '../config/llm';

/** LLM 选择器组件 */
export function LLMSelector(): React.ReactElement {
  const { llmProvider, setLLMProvider } = useChatStore();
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
      <Typography variant="caption" sx={{ color: '#64748b', mb: 1, display: 'block' }}>
        选择 LLM
      </Typography>
      <FormControl fullWidth size="small">
        <Select
          value={selectedProvider}
          onChange={handleChange}
          sx={{
            bgcolor: 'rgba(255,255,255,0.04)',
            color: '#e2e8f0',
            '& .MuiOutlinedInput-notchedOutline': {
              borderColor: 'rgba(255,255,255,0.1)',
            },
            '&:hover .MuiOutlinedInput-notchedOutline': {
              borderColor: 'rgba(124,58,237,0.4)',
            },
            '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
              borderColor: '#7c3aed',
            },
            '& .MuiSvgIcon-root': {
              color: '#94a3b8',
            },
          }}
        >
          {Object.entries(LLM_PROVIDERS).map(([key, config]) => (
            <MenuItem key={key} value={key} sx={{ color: '#e2e8f0', bgcolor: '#1e293b' }}>
              {config.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Box>
  );
}