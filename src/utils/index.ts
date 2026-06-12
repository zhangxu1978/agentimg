/**
 * 工具函数
 */

/** 生成唯一 ID */
export function generateUniqueId(): string {
  return `${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

/** 下载图片（使用 fetch + blob 避免跨域问题） */
export async function downloadImage(url: string, filename?: string): Promise<void> {
  try {
    const response = await fetch(url, { mode: 'cors' });
    if (!response.ok) {
      throw new Error(`下载失败: ${response.status}`);
    }
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename || `ai-image-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    // 延迟释放 blob URL
    setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
  } catch (error) {
    // 如果 fetch 失败（跨域），尝试直接打开链接
    console.warn('Blob download failed, falling back to window.open:', error);
    window.open(url, '_blank');
  }
}

/** 格式化时间戳 */
export function formatTimestamp(ts: number): string {
  const date = new Date(ts);
  const hours = date.getHours().toString().padStart(2, '0');
  const minutes = date.getMinutes().toString().padStart(2, '0');
  return `${hours}:${minutes}`;
}

/** 截断文本 */
export function truncateText(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + '...';
}

/** 判断 API Key 是否有效（非空） */
export function hasValidApiKey(): boolean {
  const stored = localStorage.getItem('agnes_api_key');
  const envKey = import.meta.env.VITE_AGNES_API_KEY || '';
  return !!(stored || envKey);
}
