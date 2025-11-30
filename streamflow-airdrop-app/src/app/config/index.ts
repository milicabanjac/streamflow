import { ICluster } from '@streamflow/common';

/**
 * Solana network configuration
 */
export const SolanaConfig = {
  CLUSTER: ICluster.Devnet,
  CLUSTER_URL: 'https://api.devnet.solana.com',
  COMMITMENT: 'confirmed' as const,
} as const;

/**
 * Streamflow API configuration
 */
export const StreamflowConfig = {
  API_BASE_URL: 'https://staging-api.streamflow.finance/v2/api',
} as const;