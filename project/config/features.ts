/**
 * Feature Flags Configuration
 * 
 * Control which features are enabled in the application.
 * Update these flags to enable/disable features without code changes.
 */

export const FEATURES = {
  /**
   * X402 Stellar Payment Integration
   * 
   * When enabled, API routes protected with withX402() will require
   * Stellar payments before executing. The payAndFetch() client helper
   * will automatically handle payment flows.
   * 
   * To enable:
   * 1. Set X402: true
   * 2. Configure X402_CONFIG receiver address
   * 3. No code generation needed - all infrastructure is prebuilt
   */
  X402: false,
} as const;

export type FeatureFlags = typeof FEATURES;
