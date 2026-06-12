import React from 'react';
import { Box } from '@mui/material';
import { ChatPanel } from './components/ChatPanel';
import { useChatStore } from './store/chatStore';

/**
 * App 根组件
 *
 * 使用全屏布局，左侧为 API Key 配置区，右侧为聊天界面
 */
function App(): React.ReactElement {
  const { themeConfig } = useChatStore();

  return (
    <Box
      sx={{
        display: 'flex',
        height: '100vh',
        bgcolor: themeConfig.bgPrimary,
      }}
    >
      {/* 聊天面板（全屏） */}
      <Box sx={{ flex: 1 }}>
        <ChatPanel />
      </Box>
    </Box>
  );
}

export default App;
