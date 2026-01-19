/**
 * Modal 模态框组件
 * 用于显示弹窗内容
 */

import React, { ReactNode, useEffect } from 'react';
import { FiX } from 'react-icons/fi';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
  maxWidth?: string;
}

export function Modal({ isOpen, onClose, title, children, maxWidth = 'max-w-md' }: ModalProps) {
  // 按 ESC 键关闭
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    if (isOpen) {
      window.addEventListener('keydown', handleEsc);
      // 防止背景滚动
      document.body.style.overflow = 'hidden';
    }

    return () => {
      window.removeEventListener('keydown', handleEsc);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 遮罩层 */}
      <div
        className="absolute inset-0 bg-black bg-opacity-70"
        onClick={onClose}
      />
      
      {/* 模态框内容 */}
      <div className={`relative bg-bg-secondary rounded-2xl ${maxWidth} w-full max-h-[90vh] overflow-auto fade-in`}>
        {/* 标题栏 */}
        {title && (
          <div className="flex items-center justify-between p-4 border-b border-border-primary">
            <h3 className="text-lg font-bold">{title}</h3>
            <button
              onClick={onClose}
              className="p-1 hover:bg-bg-tertiary rounded-lg transition-colors"
            >
              <FiX size={24} />
            </button>
          </div>
        )}
        
        {/* 内容区域 */}
        <div className="p-4">
          {children}
        </div>
      </div>
    </div>
  );
}

