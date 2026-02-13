/**
 * payAndFetch - Client Helper for X402 Payment Flow
 * 
 * This helper automatically handles the x402 payment flow:
 * 1. Makes initial request to API
 * 2. Detects 402 Payment Required response
 * 3. Prompts user and creates payment transaction
 * 4. Signs payment via Freighter wallet
 * 5. Retries request with payment headers
 * 
 * Usage:
 * ```typescript
 * const response = await payAndFetch('/api/protected-endpoint', {
 *   method: 'GET'
 * });
 * const data = await response.json();
 * ```
 * 
 * Type-safe and handles all payment complexity automatically.
 */

import {
  Transaction,
  Keypair,
  Asset,
  Operation,
  TransactionBuilder,
  Networks,
  Horizon,
  Memo,
} from '@stellar/stellar-sdk';
import { signTransaction } from '@stellar/freighter-api';
import { FEATURES } from '@/config/features';
import { X402_CONFIG } from '@/config/x402';

interface PaymentRequiredResponse {
  error: string;
  message: string;
  payment: {
    receiver: string;
    amount: string;
    network: string;
    memo?: string;
  };
}

export interface PayAndFetchOptions extends RequestInit {
  /**
   * Skip payment prompt and throw error on 402
   */
  skipPayment?: boolean;
  
  /**
   * Custom payment amount (overrides default)
   */
  paymentAmount?: string;
  
  /**
   * Callback when payment is initiated
   */
  onPaymentInitiated?: () => void;
  
  /**
   * Callback when payment is signed
   */
  onPaymentSigned?: (txHash: string) => void;
  
  /**
   * Callback when payment is submitted
   */
  onPaymentSubmitted?: (txHash: string) => void;
}

/**
 * Create and sign a payment transaction via Freighter
 */
async function createAndSignPayment(
  senderAddress: string,
  paymentInfo: PaymentRequiredResponse['payment']
): Promise<{ transactionXDR: string; signature: string; hash: string }> {
  try {
    // Load sender account
    const server = new Horizon.Server(X402_CONFIG.HORIZON_URL);
    const account = await server.loadAccount(senderAddress);
    
    // Parse payment amount (convert XLM to stroops)
    const amountMatch = paymentInfo.amount.match(/^([\d.]+)/);
    const amountXLM = amountMatch ? amountMatch[1] : '0.1';
    
    // Build payment transaction
    const transaction = new TransactionBuilder(account, {
      fee: '100000', // 0.01 XLM fee
      networkPassphrase: X402_CONFIG.NETWORK_PASSPHRASE,
    })
      .addOperation(
        Operation.payment({
          destination: paymentInfo.receiver,
          asset: Asset.native(),
          amount: amountXLM,
        })
      )
      .addMemo(
        paymentInfo.memo
          ? Memo.text(paymentInfo.memo)
          : Memo.text(X402_CONFIG.PAYMENT_MEMO)
      )
      .setTimeout(300) // 5 minutes
      .build();
    
    const transactionXDR = transaction.toXDR();
    const txHash = transaction.hash().toString('hex');
    
    // Sign via Freighter
    const signedResult = await signTransaction(transactionXDR, {
      networkPassphrase: X402_CONFIG.NETWORK_PASSPHRASE,
    });
    
    if (!signedResult || signedResult.error) {
      throw new Error(signedResult?.error || 'Transaction signing failed');
    }
    
    // Extract signature
    const signedTx = new Transaction(signedResult.signedTxXdr, X402_CONFIG.NETWORK_PASSPHRASE);
    const signature = signedTx.signatures[0]?.signature().toString('base64') || '';
    
    return {
      transactionXDR: signedResult.signedTxXdr,
      signature,
      hash: txHash,
    };
  } catch (error: any) {
    throw new Error(`Payment creation failed: ${error.message}`);
  }
}

/**
 * Enhanced fetch with automatic x402 payment handling
 * 
 * @param url - API endpoint URL
 * @param options - Fetch options with payment callbacks
 * @returns Response from API (after payment if needed)
 */
export async function payAndFetch(
  url: string,
  options: PayAndFetchOptions = {}
): Promise<Response> {
  // If x402 is disabled, use regular fetch
  if (!FEATURES.X402) {
    return fetch(url, options);
  }
  
  const {
    skipPayment = false,
    paymentAmount,
    onPaymentInitiated,
    onPaymentSigned,
    onPaymentSubmitted,
    ...fetchOptions
  } = options;
  
  // Make initial request
  const initialResponse = await fetch(url, fetchOptions);
  
  // If not 402, return response as-is
  if (initialResponse.status !== 402) {
    return initialResponse;
  }
  
  // Check if payment is required
  const isPaymentRequired = initialResponse.headers.get('X-Payment-Required') === 'true';
  
  if (!isPaymentRequired) {
    return initialResponse;
  }
  
  // If skipPayment flag is set, throw error
  if (skipPayment) {
    throw new Error('Payment required but skipPayment flag is set');
  }
  
  // Parse payment requirements
  let paymentInfo: PaymentRequiredResponse;
  try {
    paymentInfo = await initialResponse.json();
  } catch {
    throw new Error('Failed to parse payment requirements');
  }
  
  // Get user's wallet address
  const { getAddress } = await import('@stellar/freighter-api');
  let senderAddress: string;
  
  try {
    const addressResult = await getAddress();
    senderAddress = addressResult.address;
  } catch {
    throw new Error('Please connect your Freighter wallet first');
  }
  
  // Notify payment initiated
  onPaymentInitiated?.();
  
  // Create and sign payment
  const payment = await createAndSignPayment(senderAddress, paymentInfo.payment);
  
  // Notify payment signed
  onPaymentSigned?.(payment.hash);
  
  // Submit payment to network
  try {
    const server = new Horizon.Server(X402_CONFIG.HORIZON_URL);
    const signedTx = new Transaction(payment.transactionXDR, X402_CONFIG.NETWORK_PASSPHRASE);
    await server.submitTransaction(signedTx);
    
    // Notify payment submitted
    onPaymentSubmitted?.(payment.hash);
  } catch (error: any) {
    // Transaction might already exist - that's okay
    if (!error.message?.includes('tx_bad_seq')) {
      console.warn('Payment submission warning:', error.message);
    }
  }
  
  // Retry request with payment headers
  const retryHeaders = new Headers(fetchOptions.headers);
  retryHeaders.set('X-Payment-Transaction', payment.transactionXDR);
  retryHeaders.set('X-Payment-Signature', payment.signature);
  
  const retryResponse = await fetch(url, {
    ...fetchOptions,
    headers: retryHeaders,
  });
  
  return retryResponse;
}

/**
 * Hook variant of payAndFetch for React components
 * Provides payment state management
 */
export function usePayAndFetch() {
  const [isPaymentPending, setIsPaymentPending] = React.useState(false);
  const [paymentError, setPaymentError] = React.useState<string | null>(null);
  const [lastPaymentHash, setLastPaymentHash] = React.useState<string | null>(null);
  
  const fetchWithPayment = React.useCallback(
    async (url: string, options: PayAndFetchOptions = {}) => {
      setIsPaymentPending(true);
      setPaymentError(null);
      
      try {
        const response = await payAndFetch(url, {
          ...options,
          onPaymentInitiated: () => {
            setIsPaymentPending(true);
            options.onPaymentInitiated?.();
          },
          onPaymentSigned: (hash) => {
            setLastPaymentHash(hash);
            options.onPaymentSigned?.(hash);
          },
          onPaymentSubmitted: (hash) => {
            setIsPaymentPending(false);
            options.onPaymentSubmitted?.(hash);
          },
        });
        
        return response;
      } catch (error: any) {
        setPaymentError(error.message);
        setIsPaymentPending(false);
        throw error;
      }
    },
    []
  );
  
  return {
    fetchWithPayment,
    isPaymentPending,
    paymentError,
    lastPaymentHash,
    clearPaymentError: () => setPaymentError(null),
  };
}

// Re-export React for the hook
import * as React from 'react';

/**
 * Simple wrapper around payAndFetch for non-payment scenarios
 * Falls back to regular fetch when x402 is disabled
 */
export async function safeFetch(url: string, options?: RequestInit): Promise<Response> {
  if (!FEATURES.X402) {
    return fetch(url, options);
  }
  
  return payAndFetch(url, {
    ...options,
    skipPayment: false,
  });
}
