/**
 * X402 Integration - Barrel Export
 * 
 * Central export point for all x402 functionality.
 * Import everything you need from here.
 * 
 * Example usage:
 * ```typescript
 * import { 
 *   withX402, 
 *   payAndFetch, 
 *   PaymentRequiredBanner,
 *   FEATURES 
 * } from '@/lib/x402';
 * ```
 */

// Re-export middleware
export { withX402, isX402Enabled, getX402Config } from './middleware';

// Re-export client helpers
export { payAndFetch, usePayAndFetch, safeFetch } from './client';

// Re-export types
export type { PayAndFetchOptions } from './client';
