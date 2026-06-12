import React, { useEffect } from 'react';
import { Box, IconButton, Tooltip } from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import { ChatPanel } from './components/ChatPanel';
import { Sidebar } from './components/Sidebar';
import { useChatStore } from './store/chatStore';

/**
 * App 根组件
 *
 * 使用全屏布局，左侧为侧边栏，右侧为聊天界面
 */
function App(): React.ReactElement {
  const { themeConfig, sidebarOpen, toggleSidebar, loadConversations } = useChatStore();

  // 启动时加载对话列表
  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  return (
    <Box
      sx={{
        display: 'flex',
        height: '100vh',
        bgcolor: themeConfig.bgPrimary,
      }}
    >
      {/* 侧边栏 */}
      <Sidebar />

      {/* 主内容区 */}
      <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        {/* 侧边栏切换按钮（当侧边栏关闭时显示） */}
        {!sidebarOpen && (
          <Box
            sx={{
              position: 'absolute',
              top: 16,
              left: 16,
              zIndex: 10,
            }}
          >
            <Tooltip title="显示侧边栏">
              <IconButton
                onClick={toggleSidebar}
                sx={{
                  bgcolor: themeConfig.bgCard,
                  color: themeConfig.textPrimary,
                  '&:hover': {
                    bgcolor: themeConfig.accentColor,
                    color: '#fff',
                  },
                }}
              >
                <MenuIcon />
              </IconButton>
            </Tooltip>
          </Box>
        )}

        {/* 聊天面板 */}
        <ChatPanel />
      </Box>
    </Box>
  );
}

export default App;
