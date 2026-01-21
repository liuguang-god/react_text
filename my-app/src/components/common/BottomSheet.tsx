/**
 * BottomSheet 底部弹窗（类似 Uniswap / iOS action sheet）
 * 设计目标：
 * - 代码尽量精简、可复用
 * - 行为与现有 Modal 一致：遮罩点击关闭、ESC 关闭、锁定背景滚动
 * - 动画使用项目现有的 .slide-up / .fade-in（见 index.css）
 */
import { ReactNode, useEffect } from 'react';

interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
  /**
   * 最大宽度：默认对齐手机端视觉（和 Modal 的 max-w-md 类似）
   * 需要更宽时可传入例如：'max-w-lg'
   */
  maxWidth?: string;
  /**
   * 是否允许点击遮罩关闭（某些流程可能希望强制用户选择）
   */
  closeOnOverlayClick?: boolean;
}

export function BottomSheet({
  isOpen,
  onClose,
  children,
  maxWidth = 'max-w-md',
  closeOnOverlayClick = true
}: BottomSheetProps) {
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    if (isOpen) {
      window.addEventListener('keydown', handleEsc);
      // 打开弹窗时锁住背景滚动，避免“底部弹窗滚动时页面也跟着滚”
      document.body.style.overflow = 'hidden';
    }

    return () => {
      window.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      {/* 遮罩层 */}
      <div
        className="absolute inset-0 bg-black bg-opacity-70 fade-in"
        onClick={() => {
          if (!closeOnOverlayClick) return;
          onClose();
        }}
      />

      {/* 底部弹窗内容（贴底） */}
      <div className={`relative w-full ${maxWidth} mx-auto px-4 pb-4`}>
        <div className="bg-bg-secondary border border-border-primary rounded-t-3xl rounded-b-2xl shadow-lg slide-up overflow-hidden">
          {/* 顶部“拖拽条”，纯视觉元素 */}
          <div className="flex justify-center pt-3 pb-2">
            <div className="w-10 h-1.5 rounded-full bg-border-primary opacity-70" />
          </div>
          <div className="px-4 pb-4">{children}</div>
        </div>
      </div>
    </div>
  );
}


