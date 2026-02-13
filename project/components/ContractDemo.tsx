'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { CheckCircle2, AlertCircle, Loader2, Sparkles, Terminal, Info } from "lucide-react";

/**
 * ContractDemo - Example component for interacting with Stellar smart contracts
 * 
 * This component serves as a pattern for the AI to learn from when generating
 * contract interaction code. It demonstrates:
 * - State management for input/output
 * - Loading states during async operations
 * - Error handling
 * - Calling API routes that interact with the contract
 * 
 * The AI will use this pattern to generate similar components for specific
 * contract methods defined in the generated bindings.
 */
export default function ContractDemo() {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const callContract = async () => {
    if (!input.trim()) {
      setError('Please enter a value');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      // Call the API route that interacts with the contract
      // The route uses the generated bindings to call contract methods
      const response = await fetch(`/api/contract/hello?name=${encodeURIComponent(input)}`);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}`);
      }

      const data = await response.json();
      
      // Handle different result formats
      if (Array.isArray(data.result)) {
        setResult(data.result.join(' '));
      } else if (typeof data.result === 'object') {
        setResult(JSON.stringify(data.result, null, 2));
      } else {
        setResult(String(data.result ?? data.greeting ?? 'Success'));
      }
    } catch (err) {
      console.error('Contract call failed:', err);
      setError(err instanceof Error ? err.message : 'Failed to call contract');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !loading) {
      callContract();
    }
  };

  return (
    <Card className="border-gray-800/50 bg-gradient-to-br from-gray-900/90 to-gray-900/50 backdrop-blur-sm overflow-hidden">
      {/* Animated Glow Effect */}
      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 via-pink-500/5 to-purple-500/5 pointer-events-none animate-pulse" />
      
      <CardHeader className="relative">
        <div className="flex items-center gap-3">
          <div className="relative">
            <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg blur-md opacity-50" />
            <div className="relative bg-gradient-to-br from-purple-600 to-pink-600 p-2.5 rounded-lg">
              <Terminal className="h-5 w-5 text-white" />
            </div>
          </div>
          <div>
            <CardTitle className="text-xl flex items-center gap-2">
              Smart Contract Interaction
              <Sparkles className="h-4 w-4 text-purple-400" />
            </CardTitle>
            <CardDescription className="mt-1">
              Test your deployed smart contract functions in real-time
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="relative space-y-4">
        {/* Input Section */}
        <div className="flex gap-3">
          <Input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Enter parameter value..."
            disabled={loading}
            className="flex-1"
          />
          <Button
            onClick={callContract}
            disabled={loading}
            variant="web3"
            className="px-6"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Calling...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Call Contract
              </>
            )}
          </Button>
        </div>

        {/* Result Display */}
        {result && (
          <div className="group relative overflow-hidden rounded-lg border border-green-500/20 bg-green-500/5 transition-all hover:border-green-500/40">
            <div className="p-4">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 className="h-5 w-5 text-green-400" />
                <span className="text-green-400 font-semibold text-sm">Transaction Successful</span>
              </div>
              <div className="rounded-md bg-gray-900/50 p-3 border border-green-500/20">
                <pre className="text-green-300 font-mono text-sm whitespace-pre-wrap break-all">
                  {result}
                </pre>
              </div>
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-green-500/0 via-green-500/5 to-green-500/0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-4">
            <div className="flex items-start gap-3 mb-3">
              <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <span className="text-red-400 font-semibold text-sm block mb-1">Transaction Failed</span>
                <p className="text-red-300 text-sm">{error}</p>
              </div>
            </div>
            <div className="rounded-md bg-gray-900/50 p-3 border border-red-500/20">
              <p className="text-gray-400 text-xs">
                💡 Make sure you have generated bindings and the contract is deployed to the network.
              </p>
            </div>
          </div>
        )}

        {/* Hint when no bindings */}
        {!result && !error && !loading && (
          <div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-4">
            <div className="flex items-start gap-3">
              <Info className="h-5 w-5 text-blue-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-blue-400 font-medium text-sm mb-2">Getting Started</p>
                <ol className="text-gray-400 text-sm space-y-1.5 list-decimal list-inside">
                  <li>Deploy your smart contract from <span className="text-purple-400 font-medium">Contract Mode</span></li>
                  <li>Click <span className="text-purple-400 font-medium">&quot;Generate Bindings&quot;</span> in the action panel</li>
                  <li>The AI will create TypeScript bindings and API integration</li>
                  <li>Use this interface to test your contract methods</li>
                </ol>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
