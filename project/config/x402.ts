/**
 * X402 Stellar Payment Configuration
 * 
 * Configuration for the x402-stellar payment system.
 * These settings control payment verification and network settings.
 */

import { Networks } from '@stellar/stellar-sdk';

export const X402_CONFIG = {
  /**
   * Stellar account that will receive x402 payments
   * UPDATE THIS with your receiver address before enabling x402
   */
  RECEIVER_ADDRESS: process.env.NEXT_PUBLIC_X402_RECEIVER || 'GBXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX',
  
  /**
   * Network to use for x402 payments
   * Options: 'TESTNET' | 'PUBLIC'
   */
  NETWORK: (process.env.NEXT_PUBLIC_STELLAR_NETWORK || 'TESTNET') as 'TESTNET' | 'PUBLIC',
  
  /**
   * Network passphrase for transaction signing
   */
  get NETWORK_PASSPHRASE() {
    return this.NETWORK === 'TESTNET' 
      ? Networks.TESTNET 
      : Networks.PUBLIC;
  },
  
  /**
   * Horizon server URL for transaction submission
   */
  get HORIZON_URL() {
    return this.NETWORK === 'TESTNET'
      ? 'https://horizon-testnet.stellar.org'
      : 'https://horizon.stellar.org';
  },
  
  /**
   * Default payment amount in stroops (1 XLM = 10,000,000 stroops)
   * Default: 0.1 XLM = 1,000,000 stroops
   */
  DEFAULT_AMOUNT_STROOPS: '1000000',
  
  /**
   * Memo to include in x402 payments for tracking
   */
  PAYMENT_MEMO: 'x402-api-access',
  
  /**
   * Maximum age of payment transaction in seconds (default: 5 minutes)
   */
  MAX_PAYMENT_AGE_SECONDS: 300,
} as const;

export type X402Config = typeof X402_CONFIG;
