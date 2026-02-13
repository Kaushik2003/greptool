'use client';

/**
 * X402 Demo Component
 * 
 * Demonstrates how to use payAndFetch and x402 UI components.
 * This component is feature-flagged and only appears when FEATURES.X402 = true
 * 
 * Usage in your pages:
 * import { X402Demo } from '@/components/x402/X402Demo';
 * 
 * <X402Demo />
 */

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  PaymentRequiredBanner, 
  PaymentStatusIndicator,
  PaymentInfoCard,
} from './PaymentComponents';
import { payAndFetch } from '@/lib/x402/client';
import { FEATURES } from '@/config/features';
import { Sparkles, Lock } from 'lucide-react';

export function X402Demo() {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<
    'idle' | 'pending' | 'signing' | 'submitting' | 'success' | 'error'
  >('idle');
  const [txHash, setTxHash] = useState<string | null>(null);
  const [showPaymentRequired, setShowPaymentRequired] = useState(false);

  // If x402 is disabled, don't render
  if (!FEATURES.X402) return null;

  const handleCallWithPayment = async () => {
    if (!input.trim()) {
      setError('Please enter a value');
      return;
    }

    setError(null);
    setResult(null);
    setShowPaymentRequired(false);
    setPaymentStatus('pending');

    try {
      const response = await payAndFetch(
        `/api/contract/hello?name=${encodeURIComponent(input)}`,
        {
          method: 'GET',
          onPaymentInitiated: () => {
            setPaymentStatus('signing');
            setShowPaymentRequired(true);
          },
          onPaymentSigned: (hash) => {
            setTxHash(hash);
            setPaymentStatus('submitting');
          },
          onPaymentSubmitted: (hash) => {
            setPaymentStatus('success');
            setTimeout(() => setPaymentStatus('idle'), 3000);
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const data = await response.json();
      
      if (Array.isArray(data.result)) {
        setResult(data.result.join(' '));
      } else if (typeof data.result === 'object') {
        setResult(JSON.stringify(data.result, null, 2));
      } else {
        setResult(String(data.result ?? 'Success'));
      }
      
      setPaymentStatus('success');
    } catch (err: any) {
      console.error('Call failed:', err);
      setError(err.message);
      setPaymentStatus('error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Payment Info Card */}
      <PaymentInfoCard />

      {/* Main Demo Card */}
      <Card className="border-purple-500/20 bg-gradient-to-br from-gray-900/90 to-gray-900/50 backdrop-blur-sm overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 via-pink-500/5 to-purple-500/5 pointer-events-none" />
        
        <CardHeader className="relative">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg blur-md opacity-50" />
              <div className="relative bg-gradient-to-br from-purple-600 to-pink-600 p-2.5 rounded-lg">
                <Lock className="h-5 w-5 text-white" />
              </div>
            </div>
            <div>
              <CardTitle className="text-xl flex items-center gap-2">
                X402 Protected API Call
                <Sparkles className="h-4 w-4 text-purple-400" />
              </CardTitle>
              <CardDescription className="mt-1">
                This endpoint requires Stellar payment to access
              </CardDescription>
            </div>
          </div>
        </CardHeader>

        <CardContent className="relative space-y-4">
          {/* Payment Required Banner */}
          {showPaymentRequired && (
            <PaymentRequiredBanner
              message="This API endpoint requires a small payment"
            />
          )}

          {/* Payment Status */}
          {paymentStatus !== 'idle' && (
            <PaymentStatusIndicator
              status={paymentStatus}
              txHash={txHash || undefined}
              error={error || undefined}
            />
          )}

          {/* Input Section */}
          <div className="flex gap-3">
            <Input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && paymentStatus === 'idle') {
                  handleCallWithPayment();
                }
              }}
              placeholder="Enter parameter value..."
              disabled={paymentStatus !== 'idle'}
              className="flex-1"
            />
            <Button
              onClick={handleCallWithPayment}
              disabled={paymentStatus !== 'idle'}
              variant="web3"
              className="px-6"
            >
              {paymentStatus === 'idle' ? (
                <>
                  <Lock className="h-4 w-4" />
                  Call & Pay
                </>
              ) : (
                'Processing...'
              )}
            </Button>
          </div>

          {/* Result Display */}
          {result && (
            <div className="rounded-lg border border-green-500/20 bg-green-500/5 p-4">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="h-5 w-5 text-green-400" />
                <span className="text-green-400 font-semibold text-sm">
                  Response Received
                </span>
              </div>
              <div className="rounded-md bg-gray-900/50 p-3 border border-green-500/20">
                <pre className="text-green-300 font-mono text-sm whitespace-pre-wrap break-all">
                  {result}
                </pre>
              </div>
            </div>
          )}

          {/* Error Display */}
          {error && paymentStatus === 'error' && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-4">
              <p className="text-red-300 text-sm">{error}</p>
            </div>
          )}

          {/* Info Box */}
          <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-4">
            <p className="text-blue-400 text-sm">
              💡 <strong>How it works:</strong> When you click &quot;Call & Pay&quot;, 
              the payAndFetch() helper will automatically detect the 402 response, 
              prompt Freighter to sign a payment, and retry the request with payment proof.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
