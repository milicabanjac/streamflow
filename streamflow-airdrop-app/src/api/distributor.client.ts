import { Connection } from '@solana/web3.js';
import { SolanaDistributorClient, SolanaAlignedDistributorClient } from '@streamflow/distributor/solana';
import { SolanaConfig } from '@/app/config';

// Initialize Streamflow Distributor Client
export const createDistributorClient = () => {
  return new SolanaDistributorClient({
    clusterUrl: SolanaConfig.CLUSTER_URL,
    cluster: SolanaConfig.CLUSTER,
  });
};

// Initialize Streamflow Aligned Distributor Client (for price-based airdrops)
export const createAlignedDistributorClient = () => {
  return new SolanaAlignedDistributorClient({
    clusterUrl: SolanaConfig.CLUSTER_URL,
    cluster: SolanaConfig.CLUSTER,
  });
};

// Initialize Solana Connection
export const connection = new Connection(SolanaConfig.CLUSTER_URL, SolanaConfig.COMMITMENT);