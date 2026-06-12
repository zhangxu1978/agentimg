import React from 'react';
import {
  Box,
  Typography,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Divider,
  Tooltip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import { useChatStore, type ConversationInfo } from '../store/chatStore';

/** 侧边栏组件 */
export function Sidebar(): React.ReactElement | null {
  const {
    conversations,
    currentConversationId,
    sidebarOpen,
    themeConfig,
    createNewConversation,
    loadConversation,
    deleteConversation,
    toggleSidebar,
  } = useChatStore();

  // 格式化日期显示
  const formatDate = (timestamp: number): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      return '今天';
    } else if (days === 1) {
      return '昨天';
    } else if (days < 7) {
      return `${days}天前`;
    } else {
      return date.toLocaleDateString('zh-CN', { month: 'short', day: 'numeric' });
    }
  };

  if (!sidebarOpen) {
    return null;
  }

  return (
    <Box
      sx={{
        width: 280,
        height: '100vh',
        bgcolor: themeConfig.bgPrimary,
        borderRight: `1px solid ${themeConfig.borderColor}`,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      {/* 顶部：新开对话按钮 + 关闭侧边栏 */}
      <Box
        sx={{
          p: 2,
          borderBottom: `1px solid ${themeConfig.borderColor}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Tooltip title="新开对话">
          <IconButton
            onClick={createNewConversation}
            sx={{
              bgcolor: themeConfig.accentColor,
              color: '#fff',
              '&:hover': {
                bgcolor: themeConfig.accentColor,
                opacity: 0.9,
              },
            }}
          >
            <AddIcon />
          </IconButton>
        </Tooltip>
        <Typography variant="subtitle2" sx={{ color: themeConfig.textPrimary, fontWeight: 600 }}>
          对话历史
        </Typography>
        <Tooltip title="隐藏侧边栏">
          <IconButton
            onClick={toggleSidebar}
            sx={{ color: themeConfig.textSecondary }}
          >
            <ChevronLeftIcon />
          </IconButton>
        </Tooltip>
      </Box>

      {/* 对话列表 */}
      <Box sx={{ flex: 1, overflow: 'auto' }}>
        {conversations.length === 0 ? (
          <Box sx={{ p: 3, textAlign: 'center' }}>
            <Typography variant="body2" sx={{ color: themeConfig.textSecondary }}>
              暂无对话历史
            </Typography>
            <Typography variant="caption" sx={{ color: themeConfig.textSecondary, mt: 1, display: 'block' }}>
              点击上方按钮开始新对话
            </Typography>
          </Box>
        ) : (
          <List sx={{ p: 0 }}>
            {conversations.map((conv) => (
              <ListItem
                key={conv.id}
                secondaryAction={
                  <Tooltip title="删除对话">
                    <IconButton
                      edge="end"
                      size="small"
                      onClick={() => deleteConversation(conv.id)}
                      sx={{ color: themeConfig.textSecondary }}
                    >
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                }
                sx={{
                  px: 1,
                  bgcolor: currentConversationId === conv.id ? `${themeConfig.accentColor}10` : 'transparent',
                  borderLeft: currentConversationId === conv.id ? `3px solid ${themeConfig.accentColor}` : '3px solid transparent',
                }}
              >
                <ListItemButton
                  onClick={() => loadConversation(conv.id)}
                  sx={{
                    py: 1.5,
                    '&:hover': {
                      bgcolor: `${themeConfig.accentColor}08`,
                    },
                  }}
                >
                  <ListItemText
                    primary={
                      <Typography
                        variant="body2"
                        sx={{
                          color: currentConversationId === conv.id ? themeConfig.accentColor : themeConfig.textPrimary,
                          fontWeight: currentConversationId === conv.id ? 600 : 400,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {conv.title}
                      </Typography>
                    }
                    secondary={
                      <Typography variant="caption" sx={{ color: themeConfig.textSecondary }}>
                        {formatDate(conv.updated_at)}
                      </Typography>
                    }
                  />
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        )}
      </Box>

      {/* 底部信息 */}
      <Divider sx={{ borderColor: themeConfig.borderColor }} />
      <Box sx={{ p: 2 }}>
        <Typography variant="caption" sx={{ color: themeConfig.textSecondary }}>
          共 {conversations.length} 个对话
        </Typography>
      </Box>
    </Box>
  );
}