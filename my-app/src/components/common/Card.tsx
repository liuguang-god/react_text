/**
 * Card 卡片组件
 * 用于包装内容的容器组件
 */

import React, { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  hoverable?: boolean;
}

export function Card({ children, className = '', onClick, hoverable = false }: CardProps) {
  const hoverClass = hoverable ? 'cursor-pointer hover:border-accent-blue hover:shadow-lg' : '';
  
  return (
    <div
      className={`card ${hoverClass} ${className}`}
      onClick={onClick}
    >
      {children}
    </div>
  );
}

