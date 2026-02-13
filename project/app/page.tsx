import ContractDemo from "@/components/ContractDemo";
import { X402Demo } from "@/components/x402";
import { FEATURES } from "@/config/features";
import { Sparkles, Rocket, Code2 } from "lucide-react";

export default function Home() {
  return (
    <main className="min-h-screen">
      <div className="container mx-auto px-4 py-12 max-w-6xl">
        {/* Hero Section */}
        <div className="text-center space-y-6 mb-16">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-sm font-medium mb-4">
            <Sparkles className="h-4 w-4" />
            <span>Powered by AI • Built for Web3</span>
          </div>
          
          <h1 className="text-5xl md:text-7xl font-bold tracking-tight">
            <span className="bg-gradient-to-r from-purple-400 via-pink-500 to-purple-400 bg-clip-text text-transparent animate-gradient">
Buidl on Stellar            </span>
          </h1>
          
          <p className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed">
            Your AI-powered development environment for building, testing, and deploying 
            <span className="text-purple-400 font-semibold"> smart contracts</span> on the Stellar blockchain
          </p>

          {/* Stats */}
          <div className="flex items-center justify-center gap-8 pt-8">
            <div className="text-center">
              <div className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
                &lt;1s
              </div>
              <div className="text-sm text-gray-500">Deploy Time</div>
            </div>
            <div className="h-12 w-px bg-gray-800" />
            <div className="text-center">
              <div className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
                $0.00001
              </div>
              <div className="text-sm text-gray-500">Avg Gas Fee</div>
            </div>
            <div className="h-12 w-px bg-gray-800" />
            <div className="text-center">
              <div className="text-3xl font-bold bg-gradient-to-r from-purple-400 to-pink-500 bg-clip-text text-transparent">
                5s
              </div>
              <div className="text-sm text-gray-500">Settlement</div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="space-y-6">
          {/* Contract Interaction Demo */}
          <ContractDemo />

          {/* X402 Payment Demo (only visible when FEATURES.X402 = true) */}
          {FEATURES.X402 && <X402Demo />}

          {/* Feature Cards */}
          <div className="grid md:grid-cols-2 gap-6 mt-12">
            <div className="group relative overflow-hidden rounded-lg border border-gray-800/50 bg-gradient-to-br from-gray-900/90 to-gray-900/50 backdrop-blur-sm p-6 hover:border-purple-500/30 transition-all">
              <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative">
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-purple-600 to-pink-600 flex items-center justify-center mb-4">
                  <Rocket className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Quick Deploy</h3>
                <p className="text-gray-400 text-sm leading-relaxed">
                  Deploy your smart contracts to Stellar testnet or mainnet with a single click. 
                  AI-assisted deployment ensures your contracts are optimized and secure.
                </p>
              </div>
            </div>

            <div className="group relative overflow-hidden rounded-lg border border-gray-800/50 bg-gradient-to-br from-gray-900/90 to-gray-900/50 backdrop-blur-sm p-6 hover:border-pink-500/30 transition-all">
              <div className="absolute inset-0 bg-gradient-to-r from-pink-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
              <div className="relative">
                <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-pink-600 to-purple-600 flex items-center justify-center mb-4">
                  <Code2 className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-lg font-semibold mb-2">Auto-Generate Bindings</h3>
                <p className="text-gray-400 text-sm leading-relaxed">
                  Generate TypeScript bindings automatically from your deployed contracts. 
                  Seamlessly integrate smart contracts into your frontend with type safety.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-16 pt-8 border-t border-gray-800/50">
          <p className="text-sm text-gray-500">
            Live Preview • Hot Reload Enabled • Testnet Active
          </p>
        </div>
      </div>
    </main>
  );
}
