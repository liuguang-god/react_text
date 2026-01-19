/**
 * 地址工具
 * - 兼容 ethers v6 的 checksum 规则：如果输入为“大小写混合但 checksum 错误”，会抛错
 * - 这里统一把 0x 地址转成正确 checksum（通过对全小写地址做 getAddress）
 */

import { ethers } from 'ethers';

/**
 * 将 0x 十六进制地址规范化为 checksum 地址。
 * - 若传入不是标准 0x 地址（如 ENS），原样返回
 */
export function normalizeAddress(address: string): string {
  if (!address) return address;
  // 仅处理标准 0x 地址
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) return address;
  // ethers v6：对全小写/全大写地址不会做 checksum 校验；这里先转小写再 checksum 化
  return ethers.getAddress(address.toLowerCase());
}


