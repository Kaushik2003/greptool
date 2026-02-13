/**
 * withX402 - API Route Middleware for Stellar Payment Verification
 * 
 * This middleware wrapper enforces HTTP 402 Payment Required for API routes
 * and verifies Stellar payments before executing the handler.
 * 
 * Usage:
 * ```typescript
 * export const GET = withX402(async (request: Request) => {
 *   // This code only runs after payment is verified
 *   return NextResponse.json({ data: 'protected data' });
 * });
 * ```
 * 
 * The middleware:
 * 1. Checks if x402 is enabled via FEATURES.X402
 * 2. Extracts payment proof from request headers
 * 3. Verifies the Stellar payment transaction
 * 4. Executes the handler only if payment is valid
 * 
 * Headers expected from client:
 * - X-Payment-Transaction: Base64 encoded transaction XDR
 * - X-Payment-Signature: Transaction signature
 */

import { NextResponse } from 'next/server';
import { Transaction, Horizon, Networks } from '@stellar/stellar-sdk';
import { FEATURES } from '@/config/features';
import { X402_CONFIG } from '@/config/x402';

type HandlerFunction = (
  request: Request,
  context?: any
) => Promise<Response> | Response;

interface X402VerificationResult {
  valid: boolean;
  error?: string;
  transaction?: Transaction;
  amount?: string;
  sender?: string;
}

/**
 * Verify a Stellar payment transaction
 */
async function verifyPayment(
  transactionXDR: string,
  signature: string
): Promise<X402VerificationResult> {
  try {
    // Decode the transaction
    const transaction = new Transaction(transactionXDR, X402_CONFIG.NETWORK_PASSPHRASE);
    
    // Verify transaction is properly signed
    if (!transaction.signatures || transaction.signatures.length === 0) {
      return { valid: false, error: 'Transaction not signed' };
    }
    
    // Check transaction operations
    if (transaction.operations.length === 0) {
      return { valid: false, error: 'No operations in transaction' };
    }
    
    // Find payment operation
    const paymentOp = transaction.operations.find(
      (op: any) => op.type === 'payment' && op.destination === X402_CONFIG.RECEIVER_ADDRESS
    );
    
    if (!paymentOp) {
      return {
        valid: false,
        error: `No payment to ${X402_CONFIG.RECEIVER_ADDRESS} found`,
      };
    }
    
    // Verify payment amount
    const amount = (paymentOp as any).amount;
    const amountStroops = BigInt(parseFloat(amount) * 10_000_000);
    const requiredStroops = BigInt(X402_CONFIG.DEFAULT_AMOUNT_STROOPS);
    
    if (amountStroops < requiredStroops) {
      return {
        valid: false,
        error: `Payment amount ${amount} XLM is less than required ${
          Number(requiredStroops) / 10_000_000
        } XLM`,
      };
    }
    
    // Verify transaction on network
    const server = new Horizon.Server(X402_CONFIG.HORIZON_URL);
    
    try {
      // Try to submit transaction (if not already submitted)
      await server.submitTransaction(transaction);
    } catch (err: any) {
      // Transaction might already be submitted - check if it exists
      if (err?.response?.status === 400) {
        // Check transaction history
        const txHash = transaction.hash().toString('hex');
        try {
          await server.transactions().transaction(txHash).call();
          // Transaction exists, payment is valid
        } catch {
          return { valid: false, error: 'Transaction verification failed' };
        }
      } else {
        return { valid: false, error: `Transaction submission failed: ${err.message}` };
      }
    }
    
    return {
      valid: true,
      transaction,
      amount,
      sender: transaction.source,
    };
  } catch (error: any) {
    return {
      valid: false,
      error: `Payment verification error: ${error.message}`,
    };
  }
}

/**
 * Middleware wrapper for API routes requiring payment
 * 
 * @param handler - The API route handler function
 * @returns Wrapped handler that enforces payment when x402 is enabled
 */
export function withX402(handler: HandlerFunction): HandlerFunction {
  return async (request: Request, context?: any) => {
    // If x402 is disabled, pass through to handler
    if (!FEATURES.X402) {
      return handler(request, context);
    }
    
    // Extract payment headers
    const transactionXDR = request.headers.get('X-Payment-Transaction');
    const signature = request.headers.get('X-Payment-Signature');
    
    // If no payment provided, return 402 with payment details
    if (!transactionXDR || !signature) {
      return new NextResponse(
        JSON.stringify({
          error: 'Payment Required',
          message: 'This endpoint requires payment via Stellar',
          payment: {
            receiver: X402_CONFIG.RECEIVER_ADDRESS,
            amount: `${Number(X402_CONFIG.DEFAULT_AMOUNT_STROOPS) / 10_000_000} XLM`,
            network: X402_CONFIG.NETWORK,
            memo: X402_CONFIG.PAYMENT_MEMO,
          },
        }),
        {
          status: 402,
          headers: {
            'Content-Type': 'application/json',
            'X-Payment-Required': 'true',
            'X-Payment-Receiver': X402_CONFIG.RECEIVER_ADDRESS,
            'X-Payment-Amount': X402_CONFIG.DEFAULT_AMOUNT_STROOPS,
            'X-Payment-Network': X402_CONFIG.NETWORK,
          },
        }
      );
    }
    
    // Verify the payment
    const verification = await verifyPayment(transactionXDR, signature);
    
    if (!verification.valid) {
      return new NextResponse(
        JSON.stringify({
          error: 'Payment Verification Failed',
          message: verification.error,
        }),
        {
          status: 402,
          headers: {
            'Content-Type': 'application/json',
            'X-Payment-Valid': 'false',
          },
        }
      );
    }
    
    // Payment verified - execute the handler
    console.log(`[x402] Payment verified: ${verification.amount} XLM from ${verification.sender}`);
    
    return handler(request, context);
  };
}

/**
 * Type guard to check if x402 is enabled
 */
export function isX402Enabled(): boolean {
  return FEATURES.X402;
}

/**
 * Get x402 payment configuration
 */
export function getX402Config() {
  return {
    enabled: FEATURES.X402,
    receiver: X402_CONFIG.RECEIVER_ADDRESS,
    network: X402_CONFIG.NETWORK,
    amount: `${Number(X402_CONFIG.DEFAULT_AMOUNT_STROOPS) / 10_000_000} XLM`,
  };
}
