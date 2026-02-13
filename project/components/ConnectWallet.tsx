'use client';

import { useWallet } from '../hooks/useWallet';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Wallet, LogOut, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

function ConnectWallet() {
  const { isConnected, address, isLoading, error, connect, disconnect } = useWallet();

  const handleConnect = async () => {
    try {
      await connect();
      console.log('Wallet connected!');
    } catch (err) {
      console.error('Connection failed:', err);
    }
  };

  if (isLoading) {
    return (
      <Card className="border-gray-800/50 bg-gradient-to-br from-gray-900/90 to-gray-900/50">
        <CardContent className="pt-6">
          <div className="flex items-center justify-center gap-3 py-8">
            <Loader2 className="h-5 w-5 text-purple-500 animate-spin" />
            <span className="text-gray-400">Loading wallet...</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-gray-800/50 bg-gradient-to-br from-gray-900/90 to-gray-900/50 backdrop-blur-sm overflow-hidden">
      {/* Glow Effect */}
      <div className="absolute inset-0 bg-gradient-to-r from-purple-500/10 via-transparent to-pink-500/10 pointer-events-none" />
      
      <CardHeader className="relative">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className={`absolute inset-0 ${isConnected ? 'bg-green-500' : 'bg-gray-500'} rounded-lg blur-md opacity-50`} />
              <div className={`relative ${isConnected ? 'bg-gradient-to-br from-green-500 to-emerald-600' : 'bg-gray-700'} p-2.5 rounded-lg`}>
                <Wallet className="h-5 w-5 text-white" />
              </div>
            </div>
            <div>
              <CardTitle className="text-xl">Wallet Connection</CardTitle>
              <CardDescription className="flex items-center gap-2 mt-1">
                <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`} />
                {isConnected ? 'Connected' : 'Not Connected'}
              </CardDescription>
            </div>
          </div>
          
          {isConnected ? (
            <Button
              onClick={disconnect}
              variant="outline"
              size="sm"
              className="gap-2 border-gray-700 hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-400"
            >
              <LogOut className="h-4 w-4" />
              Disconnect
            </Button>
          ) : (
            <Button
              onClick={handleConnect}
              variant="web3"
              size="sm"
              className="gap-2"
            >
              <Wallet className="h-4 w-4" />
              Connect Freighter
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="relative space-y-4">
        {isConnected && address && (
          <div className="group relative overflow-hidden rounded-lg border border-green-500/20 bg-green-500/5 p-4 transition-all hover:border-green-500/40">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-green-400 flex-shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-green-400 mb-1">Connected Address</p>
                <p className="text-sm text-green-300 font-mono break-all">{address}</p>
              </div>
            </div>
            <div className="absolute inset-0 bg-gradient-to-r from-green-500/0 via-green-500/5 to-green-500/0 opacity-0 group-hover:opacity-100 transition-opacity" />
          </div>
        )}

        {error && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-red-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-red-400 mb-1">Connection Error</p>
                <p className="text-sm text-red-300">{error}</p>
              </div>
            </div>
          </div>
        )}

        {!isConnected && !error && (
          <div className="rounded-lg border border-gray-800 bg-gray-800/30 p-4">
            <p className="text-sm text-gray-400 leading-relaxed">
              Connect your <span className="text-purple-400 font-medium">Freighter wallet</span> to interact with Stellar smart contracts and sign transactions on the blockchain.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default ConnectWallet;