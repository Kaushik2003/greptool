/**
 * Example API Route for Contract Interaction
 * 
 * This file serves as a PATTERN for the AI to learn from when generating
 * contract interaction routes. It demonstrates:
 * 
 * 1. How to import and use the generated bindings Client
 * 2. How to configure the Client with network settings
 * 3. How to call contract methods and handle responses
 * 4. Proper error handling for blockchain operations
 * 5. Optional x402 payment protection (currently disabled)
 * 
 * IMPORTANT: This route will only work AFTER bindings are generated.
 * The AI will replace this with actual implementation using the generated
 * bindings/src/index.ts file.
 * 
 * X402 INTEGRATION:
 * To enable payment protection, wrap the handler with withX402():
 * export const GET = withX402(async (request: Request) => { ... });
 * Then set FEATURES.X402 = true in config/features.ts
 */

import { NextResponse } from 'next/server';
import { withX402 } from '@/lib/x402/middleware';

// NOTE: These imports will be available after running "Generate Bindings"
// import { Client, networks } from '@/bindings/src';

/**
 * GET handler - Read-only contract interactions
 * 
 * X402 is currently disabled (FEATURES.X402 = false)
 * When enabled, this endpoint will require payment before execution
 */
const getHandler = async (request: Request) => {
  try {
    const { searchParams } = new URL(request.url);
    const name = searchParams.get('name') || 'World';

    // Check if bindings exist
    // In production, this would import from '@/bindings/src'
    // For now, return a helpful message
    
    // Example of how the actual implementation would look:
    /*
    const contract = new Client({
      ...networks.testnet,  // or networks.mainnet
      rpcUrl: 'https://soroban-testnet.stellar.org:443',
    });

    // Call the contract method
    const tx = await contract.hello({ to: name });
    const result = tx.result;

    return NextResponse.json({ 
      result,
      success: true 
    });
    */

    // Placeholder response until bindings are generated
    return NextResponse.json({
      result: ['Hello', name],
      success: true,
      note: 'This is a placeholder. Generate bindings to enable real contract calls.'
    });

  } catch (error) {
    console.error('Contract call error:', error);
    
    // Handle specific Stellar/Soroban errors
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    
    return NextResponse.json(
      { 
        error: errorMessage,
        success: false,
        hint: 'Make sure the contract is deployed and bindings are generated.'
      },
      { status: 500 }
    );
  }
};

// Export with x402 protection (currently disabled by FEATURES.X402 = false)
export const GET = withX402(getHandler);

/**
 * POST handler for contract methods that modify state
 * 
 * Use POST for contract methods that:
 * - Modify blockchain state
 * - Require transaction signing
 * - Need request body parameters
 * 
 * X402 protection can also be applied here:
 * export const POST = withX402(postHandler);
 */
const postHandler = async (request: Request) => {
  try {
    const body = await request.json();
    const { params } = body;

    // Example of calling a state-modifying contract method:
    /*
    const contract = new Client({
      ...networks.testnet,
      rpcUrl: 'https://soroban-testnet.stellar.org:443',
    });

    // For methods that modify state, you might need to sign the transaction
    const tx = await contract.someMethod(params);
    
    // If the method requires signing:
    // const signedTx = await signTransaction(tx);
    // const result = await contract.submitTransaction(signedTx);

    return NextResponse.json({ 
      result: tx.result,
      success: true 
    });
    */

    return NextResponse.json({
      success: true,
      note: 'POST handler placeholder. Implement after generating bindings.',
      receivedParams: params
    });

  } catch (error) {
    console.error('Contract call error:', error);
    
    return NextResponse.json(
      { 
        error: error instanceof Error ? error.message : 'Unknown error',
        success: false 
      },
      { status: 500 }
    );
  }
};

// Export POST handler (x402 protection optional - add withX402() wrapper to enable)
export const POST = postHandler;
