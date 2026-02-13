'use client';

/**
 * X402 UI Components
 * 
 * Ready-to-use UI components for x402 payment flows.
 * All components are gated behind FEATURES.X402 flag.
 */

import React from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, CheckCircle2, Loader2, Wallet, Coins, Info } from 'lucide-react';
import { FEATURES } from '@/config/features';
import { X402_CONFIG } from '@/config/x402';

/**
 * Payment Required Banner
 * Shows when an API endpoint requires payment
 */
export function PaymentRequiredBanner({
  amount = `${Number(X402_CONFIG.DEFAULT_AMOUNT_STROOPS) / 10_000_000} XLM`,
  message = 'This feature requires a small payment to access',
  onPayNow,
}: {
  amount?: string;
  message?: string;
  onPayNow?: () => void;
}) {
  if (!FEATURES.X402) return null;
  
  return (
    <Card className="border-yellow-500/20 bg-yellow-500/5">
      <CardContent className="pt-6">
        <div className="flex items-start gap-4">
          <div className="rounded-lg bg-yellow-500/10 p-2">
            <Coins className="h-5 w-5 text-yellow-500" />
          </div>
          <div className="flex-1 space-y-3">
            <div>
              <h3 className="font-semibold text-yellow-400 mb-1">Payment Required</h3>
              <p className="text-sm text-gray-400">{message}</p>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-sm">
                <span className="text-gray-500">Amount:</span>{' '}
                <span className="font-mono font-semibold text-yellow-400">{amount}</span>
              </div>
              <div className="text-sm">
                <span className="text-gray-500">Network:</span>{' '}
                <Badge variant="outline" className="ml-1">
                  {X402_CONFIG.NETWORK}
                </Badge>
              </div>
            </div>
            {onPayNow && (
              <Button
                variant="web3"
                size="sm"
                onClick={onPayNow}
                className="gap-2"
              >
                <Wallet className="h-4 w-4" />
                Pay Now
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Payment Status Indicator
 * Shows payment processing status
 */
export function PaymentStatusIndicator({
  status,
  txHash,
  error,
}: {
  status: 'idle' | 'pending' | 'signing' | 'submitting' | 'success' | 'error';
  txHash?: string;
  error?: string;
}) {
  if (!FEATURES.X402) return null;
  
  const statusConfig = {
    idle: {
      icon: Info,
      color: 'text-gray-400',
      bgColor: 'bg-gray-500/10',
      borderColor: 'border-gray-500/20',
      label: 'Ready',
      animate: false,
    },
    pending: {
      icon: Loader2,
      color: 'text-blue-400',
      bgColor: 'bg-blue-500/10',
      borderColor: 'border-blue-500/20',
      label: 'Initiating payment...',
      animate: true,
    },
    signing: {
      icon: Loader2,
      color: 'text-purple-400',
      bgColor: 'bg-purple-500/10',
      borderColor: 'border-purple-500/20',
      label: 'Sign transaction in Freighter',
      animate: true,
    },
    submitting: {
      icon: Loader2,
      color: 'text-yellow-400',
      bgColor: 'bg-yellow-500/10',
      borderColor: 'border-yellow-500/20',
      label: 'Submitting to network...',
      animate: true,
    },
    success: {
      icon: CheckCircle2,
      color: 'text-green-400',
      bgColor: 'bg-green-500/10',
      borderColor: 'border-green-500/20',
      label: 'Payment confirmed',
      animate: false,
    },
    error: {
      icon: AlertCircle,
      color: 'text-red-400',
      bgColor: 'bg-red-500/10',
      borderColor: 'border-red-500/20',
      label: error || 'Payment failed',
      animate: false,
    },
  };
  
  const config = statusConfig[status];
  const Icon = config.icon;
  
  return (
    <div
      className={`rounded-lg border p-3 ${config.borderColor} ${config.bgColor}`}
    >
      <div className="flex items-center gap-3">
        <Icon
          className={`h-5 w-5 ${config.color} ${
            config.animate ? 'animate-spin' : ''
          }`}
        />
        <div className="flex-1">
          <p className={`text-sm font-medium ${config.color}`}>
            {config.label}
          </p>
          {txHash && (
            <p className="text-xs text-gray-500 font-mono mt-1">
              {txHash.slice(0, 8)}...{txHash.slice(-8)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Payment Button
 * Button that triggers payment flow with built-in states
 */
export function PaymentButton({
  onClick,
  isProcessing = false,
  disabled = false,
  amount,
  children = 'Make Payment',
}: {
  onClick?: () => void;
  isProcessing?: boolean;
  disabled?: boolean;
  amount?: string;
  children?: React.ReactNode;
}) {
  if (!FEATURES.X402) return null;
  
  return (
    <Button
      variant="web3"
      onClick={onClick}
      disabled={disabled || isProcessing}
      className="gap-2"
    >
      {isProcessing ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          Processing...
        </>
      ) : (
        <>
          <Wallet className="h-4 w-4" />
          {children}
          {amount && (
            <span className="ml-2 opacity-75">({amount})</span>
          )}
        </>
      )}
    </Button>
  );
}

/**
 * Payment Info Card
 * Shows x402 configuration and status
 */
export function PaymentInfoCard() {
  if (!FEATURES.X402) return null;
  
  return (
    <Card className="border-gray-800/50 bg-gradient-to-br from-gray-900/90 to-gray-900/50">
      <CardHeader>
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-gradient-to-br from-purple-600 to-pink-600 p-2">
            <Coins className="h-5 w-5 text-white" />
          </div>
          <div>
            <CardTitle className="text-lg">Payment Configuration</CardTitle>
            <CardDescription>X402 Stellar Payment System</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-gray-500">Status:</span>
            <Badge variant="outline" className="ml-2">
              {FEATURES.X402 ? 'Enabled' : 'Disabled'}
            </Badge>
          </div>
          <div>
            <span className="text-gray-500">Network:</span>
            <Badge variant="outline" className="ml-2">
              {X402_CONFIG.NETWORK}
            </Badge>
          </div>
          <div className="col-span-2">
            <span className="text-gray-500">Default Amount:</span>
            <span className="ml-2 font-mono text-purple-400">
              {Number(X402_CONFIG.DEFAULT_AMOUNT_STROOPS) / 10_000_000} XLM
            </span>
          </div>
          <div className="col-span-2">
            <span className="text-gray-500 block mb-1">Receiver:</span>
            <code className="text-xs text-green-400 break-all bg-gray-800/50 p-2 rounded">
              {X402_CONFIG.RECEIVER_ADDRESS}
            </code>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

/**
 * Protected Content Wrapper
 * Wraps content that requires payment
 */
export function ProtectedContent({
  children,
  fallback,
  requirePayment = false,
}: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  requirePayment?: boolean;
}) {
  if (!FEATURES.X402 || !requirePayment) {
    return <>{children}</>;
  }
  
  return fallback ? <>{fallback}</> : null;
}
