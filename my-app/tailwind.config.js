/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // 背景色 - 基于原型图的深色主题
        'bg-primary': '#0A0E13',      // 主背景色（深黑色）
        'bg-secondary': '#151A23',    // 卡片背景色（深灰色）
        'bg-tertiary': '#1F2633',     // 输入框背景色（浅灰色）
        
        // 强调色 - 用于突出显示重要信息
        'accent-gold': '#F0B90B',     // 金色（正APR、主要按钮）
        'accent-green': '#0ECB81',    // 绿色（涨幅）
        'accent-red': '#F6465D',      // 红色（跌幅）
        'accent-blue': '#3B82F6',     // 蓝色（连接按钮）
        
        // 文字色 - 三级层次
        'text-primary': '#FFFFFF',    // 主要文字（白色）
        'text-secondary': '#B7BDC6',  // 次要文字（浅灰）
        'text-tertiary': '#5E6673',   // 辅助文字（深灰）
        
        // 边框色
        'border-primary': '#2B3139',  // 边框颜色
      },
      // 自定义容器最大宽度
      maxWidth: {
        'mobile': '480px',
      },
      // 自定义阴影
      boxShadow: {
        'card': '0 4px 6px -1px rgba(0, 0, 0, 0.3), 0 2px 4px -1px rgba(0, 0, 0, 0.2)',
      },
    },
  },
  plugins: [],
}

