import React, { useState, useEffect } from 'react';
import { Box, TextField, Button, Typography, IconButton, InputAdornment, Divider } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import SaveIcon from '@mui/icons-material/Save';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import { useChatStore } from '../store/chatStore';

/** API Key 输入组件 — 支持 LLM 和生图模型 API Key */
export function ApiKeyInput(): React.ReactElement {
  const {
    llmApiKey,
    agnesApiKey,
    sensenovaApiKey,
    minimaxApiKey,
    setLLMApiKey,
    setAgnesApiKey,
    setSenseNovaApiKey,
    setMinimaxApiKey,
  } = useChatStore();

  const [llmKeyInput, setLLMKeyInput] = useState(llmApiKey);
  const [agnesKeyInput, setAgnesKeyInput] = useState(agnesApiKey);
  const [sensenovaKeyInput, setSensenovaKeyInput] = useState(sensenovaApiKey);
  const [minimaxKeyInput, setMinimaxKeyInput] = useState(minimaxApiKey);
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);

  // 同步外部状态
  useEffect(() => {
    setLLMKeyInput(llmApiKey);
    setAgnesKeyInput(agnesApiKey);
    setSensenovaKeyInput(sensenovaApiKey);
    setMinimaxKeyInput(minimaxApiKey);
  }, [llmApiKey, agnesApiKey, sensenovaApiKey, minimaxApiKey]);

  /** 保存所有 Key */
  const handleSave = () => {
    setLLMApiKey(llmKeyInput.trim());
    setAgnesApiKey(agnesKeyInput.trim());
    setSenseNovaApiKey(sensenovaKeyInput.trim());
    setMinimaxApiKey(minimaxKeyInput.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  /** 是否有有效的 LLM Key */
  const hasLLMKey = !!llmApiKey;
  const hasAgnesKey = !!agnesApiKey;
  const hasSensenovaKey = !!sensenovaApiKey;
  const hasMinimaxKey = !!minimaxApiKey;

  return (
    <Box>
      <Typography variant="caption" sx={{ color: '#64748b', mb: 1, display: 'block' }}>
        API Keys
      </Typography>

      {/* LLM API Key */}
      <TextField
        fullWidth
        size="small"
        type={showKey ? 'text' : 'password'}
        placeholder="LLM API Key（DeepSeek / Qwen）"
        value={llmKeyInput}
        onChange={(e) => setLLMKeyInput(e.target.value)}
        sx={{
          mb: 1,
          '& .MuiOutlinedInput-root': {
            bgcolor: 'rgba(255,255,255,0.04)',
            borderRadius: 1.5,
            color: '#e2e8f0',
            fontSize: '0.8rem',
            '& fieldset': {
              borderColor: 'rgba(255,255,255,0.1)',
            },
            '&:hover fieldset': {
              borderColor: 'rgba(124,58,237,0.4)',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#7c3aed',
            },
          },
          '& .MuiInputBase-input::placeholder': {
            color: '#475569',
            opacity: 1,
          },
        }}
      />

      {/* Agnes API Key */}
      <TextField
        fullWidth
        size="small"
        type={showKey ? 'text' : 'password'}
        placeholder="Agnes API Key（可选）"
        value={agnesKeyInput}
        onChange={(e) => setAgnesKeyInput(e.target.value)}
        sx={{
          mb: 1,
          '& .MuiOutlinedInput-root': {
            bgcolor: 'rgba(255,255,255,0.04)',
            borderRadius: 1.5,
            color: '#e2e8f0',
            fontSize: '0.8rem',
            '& fieldset': {
              borderColor: 'rgba(255,255,255,0.1)',
            },
            '&:hover fieldset': {
              borderColor: 'rgba(236,72,153,0.4)',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#ec4899',
            },
          },
          '& .MuiInputBase-input::placeholder': {
            color: '#475569',
            opacity: 1,
          },
        }}
      />

      {/* SenseNova API Key */}
      <TextField
        fullWidth
        size="small"
        type={showKey ? 'text' : 'password'}
        placeholder="SenseNova API Key（可选）"
        value={sensenovaKeyInput}
        onChange={(e) => setSensenovaKeyInput(e.target.value)}
        sx={{
          mb: 1,
          '& .MuiOutlinedInput-root': {
            bgcolor: 'rgba(255,255,255,0.04)',
            borderRadius: 1.5,
            color: '#e2e8f0',
            fontSize: '0.8rem',
            '& fieldset': {
              borderColor: 'rgba(255,255,255,0.1)',
            },
            '&:hover fieldset': {
              borderColor: 'rgba(59,130,246,0.4)',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#3b82f6',
            },
          },
          '& .MuiInputBase-input::placeholder': {
            color: '#475569',
            opacity: 1,
          },
        }}
      />

      {/* MiniMax API Key */}
      <TextField
        fullWidth
        size="small"
        type={showKey ? 'text' : 'password'}
        placeholder="MiniMax API Key（推荐）"
        value={minimaxKeyInput}
        onChange={(e) => setMinimaxKeyInput(e.target.value)}
        sx={{
          mb: 1,
          '& .MuiOutlinedInput-root': {
            bgcolor: 'rgba(255,255,255,0.04)',
            borderRadius: 1.5,
            color: '#e2e8f0',
            fontSize: '0.8rem',
            '& fieldset': {
              borderColor: 'rgba(255,255,255,0.1)',
            },
            '&:hover fieldset': {
              borderColor: 'rgba(249,115,22,0.4)',
            },
            '&.Mui-focused fieldset': {
              borderColor: '#f97316',
            },
          },
          '& .MuiInputBase-input::placeholder': {
            color: '#475569',
            opacity: 1,
          },
        }}
      />

      {/* 显示/隐藏按钮 */}
      <IconButton
        size="small"
        onClick={() => setShowKey(!showKey)}
        sx={{
          color: '#64748b',
          mb: 1,
          '&:hover': { color: '#94a3b8' },
        }}
      >
        {showKey ? <VisibilityOffIcon fontSize="small" /> : <VisibilityIcon fontSize="small" />}
      </IconButton>

      <Divider sx={{ my: 1, borderColor: 'rgba(255,255,255,0.1)' }} />

      {/* 保存按钮 */}
      <Button
        fullWidth
        size="small"
        variant={saved ? 'outlined' : 'contained'}
        onClick={handleSave}
        startIcon={saved ? <CheckCircleIcon /> : <SaveIcon />}
        sx={{
          mt: 1,
          bgcolor: saved ? 'transparent' : '#7c3aed',
          color: saved ? '#4ade80' : '#fff',
          borderColor: saved ? '#4ade80' : '#7c3aed',
          textTransform: 'none',
          fontSize: '0.75rem',
          '&:hover': {
            bgcolor: saved ? 'rgba(74,222,128,0.1)' : '#6d28d9',
          },
        }}
      >
        {saved ? '已保存' : '保存所有 Key'}
      </Button>

      {/* 状态提示 */}
      <Box sx={{ mt: 1 }}>
        {hasLLMKey && (
          <Typography variant="caption" sx={{ color: '#4ade80', display: 'block', fontSize: '0.7rem' }}>
            ✓ LLM API Key 已配置
          </Typography>
        )}
        {!hasLLMKey && (
          <Typography variant="caption" sx={{ color: '#f87171', display: 'block', fontSize: '0.7rem' }}>
            ⚠ LLM API Key 未配置
          </Typography>
        )}
        {hasAgnesKey && (
          <Typography variant="caption" sx={{ color: '#f9a8d4', display: 'block', fontSize: '0.7rem' }}>
            ✓ Agnes API Key 已配置
          </Typography>
        )}
        {hasSensenovaKey && (
          <Typography variant="caption" sx={{ color: '#60a5fa', display: 'block', fontSize: '0.7rem' }}>
            ✓ SenseNova API Key 已配置
          </Typography>
        )}
        {hasMinimaxKey && (
          <Typography variant="caption" sx={{ color: '#fb923c', display: 'block', fontSize: '0.7rem' }}>
            ✓ MiniMax API Key 已配置（默认模型）
          </Typography>
        )}
      </Box>
    </Box>
  );
}