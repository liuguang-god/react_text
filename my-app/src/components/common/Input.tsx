/**
 * Input 输入框组件
 * 支持前缀、后缀和最大值按钮
 */

import React, { InputHTMLAttributes, ReactNode } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  prefix?: ReactNode;
  suffix?: ReactNode;
  onMaxClick?: () => void;
  maxValue?: string;
}

export function Input({
  label,
  error,
  prefix,
  suffix,
  onMaxClick,
  maxValue,
  className = '',
  ...props
}: InputProps) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm text-text-secondary mb-2">
          {label}
        </label>
      )}
      
      <div className={`input-container ${error ? 'border-accent-red' : ''}`}>
        <div className="flex items-center justify-between">
          {/* 前缀（如代币图标和符号） */}
          {prefix && <div className="flex items-center mr-3">{prefix}</div>}
          
          {/* 输入框 */}
          <input
            className={`input-base flex-1 text-2xl font-bold ${className}`}
            {...props}
          />
          
          {/* MAX 按钮 */}
          {onMaxClick && maxValue && (
            <button
              type="button"
              onClick={onMaxClick}
              className="ml-2 px-3 py-1 bg-accent-blue text-white text-sm rounded-lg hover:bg-blue-600 transition-colors"
            >
              MAX
            </button>
          )}
          
          {/* 后缀 */}
          {suffix && <div className="ml-3">{suffix}</div>}
        </div>
        
        {/* 辅助文本（如USD价值） */}
        {maxValue && (
          <div className="text-text-tertiary text-sm mt-2">
            余额: {maxValue}
          </div>
        )}
      </div>
      
      {/* 错误提示 */}
      {error && (
        <div className="text-accent-red text-sm mt-1">
          {error}
        </div>
      )}
    </div>
  );
}

