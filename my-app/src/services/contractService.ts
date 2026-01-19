/**
 * 合约调用服务
 * 提供与智能合约交互的通用功能
 */

import { ethers, Contract } from 'ethers';
import { getProvider, getReadProvider } from './web3Service';
import { normalizeAddress } from '../utils/address';

/**
 * 获取合约实例（只读）
 * @param address 合约地址
 * @param abi 合约 ABI
 * @returns 合约实例
 */
export function getContract(address: string, abi: any[]): Contract | null {
  console.log('📄 [Ethers.js] 创建只读合约实例...');
  console.log('   合约地址:', address);
  console.log('   标准化地址:', normalizeAddress(address));
  console.log('   ABI 方法数量:', abi.filter(item => item.type === 'function').length);
  
  // 只读查询统一走 RPC Provider，避免依赖 MetaMask 当前网络
  const provider = getReadProvider();
  
  try {
    const contract = new ethers.Contract(normalizeAddress(address), abi, provider);
    console.log('✅ [Ethers.js] 只读合约实例创建成功');
    return contract;
  } catch (error) {
    console.error('❌ [Ethers.js] 创建合约实例失败:', error);
    return null;
  }
}

/**
 * 获取可写的合约实例（需要签名者）
 * @param address 合约地址
 * @param abi 合约 ABI
 * @param signerAddress 签名者地址
 * @returns 合约实例
 */
export async function getContractWithSigner(
  address: string,
  abi: any[],
  signerAddress?: string
): Promise<Contract | null> {
  console.log('✍️ [Ethers.js] 创建可写合约实例（带签名者）...');
  console.log('   合约地址:', address);
  console.log('   标准化地址:', normalizeAddress(address));
  console.log('   签名者地址:', signerAddress || '默认账户');
  console.log('   ABI 方法数量:', abi.filter(item => item.type === 'function').length);
  
  const provider = getProvider();
  if (!provider) {
    console.error('❌ [Ethers.js] 无法获取 Provider，无法创建签名合约');
    return null;
  }

  try {
    console.log('📤 [Ethers.js] 获取 Signer...');
    const signer = await provider.getSigner(signerAddress);
    const signerAddress_actual = await signer.getAddress();
    console.log('✅ [Ethers.js] Signer 获取成功');
    console.log('   实际签名者地址:', signerAddress_actual);
    
    const contract = new ethers.Contract(normalizeAddress(address), abi, signer);
    console.log('✅ [Ethers.js] 可写合约实例创建成功');
    return contract;
  } catch (error) {
    console.error('❌ [Ethers.js] 创建签名合约实例失败:', error);
    return null;
  }
}

/**
 * 调用合约的只读方法
 * @param contract 合约实例
 * @param method 方法名
 * @param params 方法参数
 * @returns 调用结果
 */
export async function callContractMethod(
  contract: Contract,
  method: string,
  params: any[] = []
): Promise<any> {
  console.log('📞 [Ethers.js] 调用合约只读方法...');
  console.log('   合约地址:', contract.target);
  console.log('   方法名:', method);
  console.log('   参数:', params.length > 0 ? params : '无参数');
  
  try {
    console.log('📤 [Ethers.js] 发送合约调用请求...');
    const result = await contract[method](...params);
    console.log('✅ [Ethers.js] 合约方法调用成功');
    console.log('   返回结果:', result);
    return result;
  } catch (error) {
    console.error(`❌ [Ethers.js] 调用合约方法 ${method} 失败:`, error);
    throw error;
  }
}

/**
 * 发送交易到合约
 * @param contract 合约实例（需要签名者）
 * @param method 方法名
 * @param params 方法参数
 * @param overrides 交易覆盖参数（如 value, gasLimit 等）
 * @returns 交易回执
 */
export async function sendContractTransaction(
  contract: Contract,
  method: string,
  params: any[] = [],
  overrides: any = {}
): Promise<ethers.ContractTransactionReceipt | null> {
  console.log('💸 [Ethers.js] 准备发送合约交易...');
  console.log('   合约地址:', contract.target);
  console.log('   方法名:', method);
  console.log('   参数:', params.length > 0 ? params : '无参数');
  if (Object.keys(overrides).length > 0) {
    console.log('   交易覆盖参数:', overrides);
  }
  
  try {
    console.log('📤 [Ethers.js] 调用合约方法，等待用户确认...');
    const tx = await contract[method](...params, overrides);
    console.log('✅ [Ethers.js] 交易已发送');
    console.log('   交易哈希:', tx.hash);
    console.log('   交易详情:', {
      to: tx.to,
      from: tx.from,
      value: tx.value?.toString(),
      gasLimit: tx.gasLimit?.toString(),
      gasPrice: tx.gasPrice?.toString()
    });
    
    console.log('⏳ [Ethers.js] 等待交易确认...');
    const receipt = await tx.wait();
    console.log('✅ [Ethers.js] 交易已确认');
    console.log('   确认哈希:', receipt?.hash);
    console.log('   区块号:', receipt?.blockNumber);
    console.log('   Gas 使用量:', receipt?.gasUsed?.toString());
    console.log('   状态:', receipt?.status === 1 ? '成功' : '失败');
    
    return receipt;
  } catch (error: any) {
    console.error('❌ [Ethers.js] 发送交易失败:', error);
    console.error('   错误代码:', error.code);
    console.error('   错误信息:', error.message);
    
    // 解析错误信息
    if (error.code === 'ACTION_REJECTED') {
      console.warn('⚠️ [Ethers.js] 用户拒绝了交易');
      throw new Error('用户拒绝了交易');
    } else if (error.code === 'INSUFFICIENT_FUNDS') {
      console.warn('⚠️ [Ethers.js] 余额不足');
      throw new Error('余额不足');
    } else if (error.message) {
      throw new Error(error.message);
    } else {
      throw new Error('交易失败');
    }
  }
}

/**
 * 估算 Gas 费用
 * @param contract 合约实例
 * @param method 方法名
 * @param params 方法参数
 * @param overrides 交易覆盖参数
 * @returns 估算的 Gas 值
 */
export async function estimateGas(
  contract: Contract,
  method: string,
  params: any[] = [],
  overrides: any = {}
): Promise<bigint> {
  console.log('⛽ [Ethers.js] 估算 Gas 费用...');
  console.log('   合约地址:', contract.target);
  console.log('   方法名:', method);
  
  try {
    console.log('📤 [Ethers.js] 发送 Gas 估算请求...');
    const gasEstimate = await contract[method].estimateGas(...params, overrides);
    console.log('✅ [Ethers.js] Gas 估算成功');
    console.log('   估算 Gas:', gasEstimate.toString());
    return gasEstimate;
  } catch (error) {
    console.error('❌ [Ethers.js] 估算 Gas 失败:', error);
    console.warn('⚠️ [Ethers.js] 返回默认 Gas 值: 300000');
    // 返回一个默认值
    return 300000n;
  }
}

/**
 * 批量调用合约方法（Multicall）
 * 注意：这是简化版本，实际生产环境建议使用 Multicall 合约
 * @param calls 调用配置数组
 * @returns 结果数组
 */
export async function multicall(
  calls: Array<{
    contract: Contract;
    method: string;
    params: any[];
  }>
): Promise<any[]> {
  console.log('📦 [Ethers.js] 开始批量调用合约方法...');
  console.log('   调用数量:', calls.length);
  calls.forEach((call, index) => {
    console.log(`   调用 ${index + 1}: ${call.contract.target}.${call.method}()`);
  });
  
  try {
    console.log('📤 [Ethers.js] 并行执行所有调用...');
    const promises = calls.map(call =>
      callContractMethod(call.contract, call.method, call.params)
    );
    const results = await Promise.all(promises);
    console.log('✅ [Ethers.js] 批量调用成功');
    console.log('   返回结果数量:', results.length);
    return results;
  } catch (error) {
    console.error('❌ [Ethers.js] 批量调用失败:', error);
    throw error;
  }
}

/**
 * 等待交易确认
 * @param txHash 交易哈希
 * @param confirmations 确认数（默认1）
 * @returns 交易回执
 */
export async function waitForTransaction(
  txHash: string,
  confirmations: number = 1
): Promise<ethers.TransactionReceipt | null> {
  console.log('⏳ [Ethers.js] 等待交易确认...');
  console.log('   交易哈希:', txHash);
  console.log('   需要确认数:', confirmations);
  
  const provider = getProvider();
  if (!provider) {
    console.error('❌ [Ethers.js] 无法获取 Provider');
    return null;
  }

  try {
    console.log('📤 [Ethers.js] 调用 provider.waitForTransaction()...');
    const receipt = await provider.waitForTransaction(txHash, confirmations);
    if (receipt) {
      console.log('✅ [Ethers.js] 交易确认成功');
      console.log('   区块号:', receipt.blockNumber);
      console.log('   确认数:', receipt.confirmations);
      console.log('   状态:', receipt.status === 1 ? '成功' : '失败');
    } else {
      console.warn('⚠️ [Ethers.js] 交易回执为 null');
    }
    return receipt;
  } catch (error) {
    console.error('❌ [Ethers.js] 等待交易确认失败:', error);
    return null;
  }
}

