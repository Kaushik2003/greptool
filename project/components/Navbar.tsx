'use client';

import Link from "next/link";
import { Wallet, Zap, Code2, Github, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/hooks/useWallet";

export function Navbar() {
  const { isConnected, address, isLoading, connect, disconnect } = useWallet();

  const handleConnect = async () => {
    try {
      await connect();
    } catch (err) {
      console.error('Connection failed:', err);
    }
  };

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-gray-800/50 bg-gray-950/80 backdrop-blur-xl supports-[backdrop-filter]:bg-gray-950/60">
      <div className="container mx-auto px-4">
        <div className="flex h-16 items-center justify-between">
          {/* Logo and Brand */}
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="relative">
                <div className="absolute inset-0 bg-gradient-to-r from-purple-600 to-pink-600 rounded-lg blur-md opacity-75 group-hover:opacity-100 transition-opacity" />
                <div className="relative bg-gradient-to-r from-purple-600 to-pink-600 p-2 rounded-lg">
                  <Zap className="h-5 w-5 text-white" />
                </div>
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
                Stellar Dapp
              </span>
            </Link>

            {/* Navigation Links */}
            <div className="hidden md:flex items-center gap-6">
              <Link 
                href="#" 
                className="text-sm text-gray-400 hover:text-white transition-colors flex items-center gap-1"
              >
                <Code2 className="h-4 w-4" />
                Contracts
              </Link>
              <Link 
                href="#" 
                className="text-sm text-gray-400 hover:text-white transition-colors"
              >
                Docs
              </Link>
              <Link 
                href="#" 
                className="text-sm text-gray-400 hover:text-white transition-colors"
              >
                Explorer
              </Link>
            </div>
          </div>

          {/* Right Side Actions */}
          <div className="flex items-center gap-3">
            {/* Network Indicator */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20">
              <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              <span className="text-xs font-medium text-blue-400">Testnet</span>
            </div>

            {/* Wallet Connect Button */}
            {isLoading ? (
              <Button variant="outline" size="sm" disabled className="gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="hidden sm:inline">Loading...</span>
              </Button>
            ) : isConnected ? (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={disconnect}
                className="gap-2 border-green-500/30 bg-green-500/10 hover:bg-green-500/20"
              >
                <CheckCircle2 className="h-4 w-4 text-green-400" />
                <span className="hidden sm:inline text-green-400">
                  {address?.slice(0, 4)}...{address?.slice(-4)}
                </span>
              </Button>
            ) : (
              <Button 
                variant="web3" 
                size="sm" 
                onClick={handleConnect}
                className="gap-2"
              >
                <Wallet className="h-4 w-4" />
                <span className="hidden sm:inline">Connect</span>
              </Button>
            )}

            {/* GitHub Link */}
            <Button variant="ghost" size="icon" asChild className="hidden lg:inline-flex">
              <Link href="https://github.com" target="_blank" rel="noopener noreferrer">
                <Github className="h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </div>

      {/* Glow Effect */}
      <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-purple-500/50 to-transparent" />
    </nav>
  );
}
