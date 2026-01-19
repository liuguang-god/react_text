/**
 * Token 类型定义（抽出来避免多文件相互依赖/循环引用）
 */

export interface Token {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoURI?: string;
  isPredefined: boolean;
}


