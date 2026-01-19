/**
 * Button 通用按钮组件
 * 支持多种样式变体和加载状态
 */

import React, { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'blue' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  disabled,
  children,
  className = '',
  ...props
}: ButtonProps) {
  // 基础样式
  const baseClasses = 'font-medium rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed';

  // 变体样式
  const variantClasses = {
    primary: 'bg-accent-gold text-black hover:bg-yellow-500 active:scale-95',
    secondary: 'bg-bg-tertiary text-text-primary hover:bg-opacity-80',
    blue: 'bg-accent-blue text-white hover:bg-blue-600',
    outline: 'border-2 border-accent-gold text-accent-gold hover:bg-accent-gold hover:text-black'
  };

  // 尺寸样式
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2',
    lg: 'px-6 py-3 text-lg'
  };

  // 宽度样式
  const widthClass = fullWidth ? 'w-full' : '';

  // 合并所有样式
  const classes = `${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${widthClass} ${className}`;

  return (
    <button
      className={classes}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <div className="flex items-center justify-center">
          <div className="w-5 h-5 border-2 border-current border-t-transparent rounded-full spin mr-2" />
          加载中...
        </div>
      ) : (
        children
      )}
    </button>
  );
}

