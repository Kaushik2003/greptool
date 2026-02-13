import { useState, useEffect, useCallback } from 'react';
import {
  isConnected,
  setAllowed,
  getAddress,
  signTransaction,
} from '@stellar/freighter-api';

interface WalletState {
  isConnected: boolean;
  address: string | null;
  isLoading: boolean;
  error: string | null;
}

const NETWORK_PASSPHRASES: Record<string, string> = {
  TESTNET: 'Test SDF Network ; September 2015',
  PUBLIC: 'Public Global Stellar Network ; September 2015',
  FUTURENET: 'Test SDF Future Network ; October 2022',
};

export function useWallet() {
  const [walletState, setWalletState] = useState<WalletState>({
    isConnected: false,
    address: null,
    isLoading: true,
    error: null,
  });

  // Check if wallet is already connected on mount
  useEffect(() => {
    const checkConnection = async () => {
      try {
        const connected = await isConnected();
        if (connected) {
          const { address } = await getAddress();
          setWalletState({
            isConnected: true,
            address,
            isLoading: false,
            error: null,
          });
        } else {
          setWalletState(prev => ({ ...prev, isLoading: false }));
        }
      } catch (err) {
        setWalletState({
          isConnected: false,
          address: null,
          isLoading: false,
          error: 'Failed to check wallet connection',
        });
      }
    };

    checkConnection();
  }, []);

  // Connect wallet function
  const connect = useCallback(async () => {
    try {
      setWalletState(prev => ({ ...prev, isLoading: true, error: null }));
      
      await setAllowed();
      const { address } = await getAddress();
      
      setWalletState({
        isConnected: true,
        address,
        isLoading: false,
        error: null,
      });
      
      return address;
    } catch (err) {
      setWalletState({
        isConnected: false,
        address: null,
        isLoading: false,
        error: 'Failed to connect wallet',
      });
      throw err;
    }
  }, []);

  // Disconnect wallet function
  const disconnect = useCallback(() => {
    setWalletState({
      isConnected: false,
      address: null,
      isLoading: false,
      error: null,
    });
  }, []);

  // Sign transaction function
  const signTx = useCallback(async (transactionXDR: string, network: string = 'TESTNET') => {
    if (!walletState.isConnected) {
      throw new Error('Wallet not connected');
    }

    try {
      const networkPassphrase = NETWORK_PASSPHRASES[network] || NETWORK_PASSPHRASES.TESTNET;
      const result = await signTransaction(transactionXDR, { networkPassphrase });
      
      if (result.error) {
        throw new Error(result.error);
      }
      
      return result.signedTxXdr;
    } catch (err) {
      setWalletState(prev => ({
        ...prev,
        error: 'Failed to sign transaction',
      }));
      throw err;
    }
  }, [walletState.isConnected]);

  return {
    ...walletState,
    connect,
    disconnect,
    signTransaction: signTx,
  };
}