import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useWallet } from '@solana/wallet-adapter-react';
import BN from 'bn.js';
import { 
  createDistributorClient,
  createAlignedDistributorClient,
  fetchClaimantData,
  fetchAirdropName,
  getTokenMetadata,
  getTokenInfo,
  fetchTokenPrice,
} from '@/api';
import type { AirdropStats } from '@/types';

// Query key factories
export const airdropKeys = {
  all: ['airdrops'] as const,
  lists: () => [...airdropKeys.all, 'list'] as const,
  details: () => [...airdropKeys.all, 'detail'] as const,
  detail: (id: string) => [...airdropKeys.details(), id] as const,
  name: (id: string) => [...airdropKeys.all, 'name', id] as const,
};

export const claimantKeys = {
  all: ['claimants'] as const,
  detail: (distributorId: string, walletAddress: string) => 
    [...claimantKeys.all, distributorId, walletAddress] as const,
};

export const tokenKeys = {
  metadata: (mint: string) => ['token-metadata', mint] as const,
  price: (mint: string) => ['token-price', mint] as const,
};

// Fetch single airdrop details
export const useAirdropDetails = (distributorId: string) => {
  return useQuery({
    queryKey: airdropKeys.detail(distributorId),
    queryFn: async () => {
      const client = createDistributorClient();
      const distributors = await client.getDistributors({ ids: [distributorId] });
      const distributor = distributors[0];

      if (!distributor) {
        throw new Error('Airdrop not found');
      }

      return distributor;
    },
    enabled: !!distributorId,
    staleTime: 30000,
  });
};

// Fetch airdrop name
export const useAirdropName = (distributorId: string) => {
  return useQuery({
    queryKey: airdropKeys.name(distributorId),
    queryFn: () => fetchAirdropName(distributorId),
    enabled: !!distributorId,
    staleTime: 5 * 60 * 1000,
  });
};

// Check if this is an aligned distributor (price-based airdrop)
export const useAlignedDistributorData = (distributorId: string) => {
  return useQuery({
    queryKey: [...airdropKeys.all, 'aligned', distributorId],
    queryFn: async () => {
      try {
        const client = createAlignedDistributorClient();
        const alignedData = await client.getAlignedDistributorData(distributorId);

        return alignedData;
      } catch (error) {
        // If it fails, it's not an aligned distributor (not price-based)
        return null;
      }
    },
    enabled: !!distributorId,
    staleTime: 5 * 60 * 1000,
    retry: false, // Don't retry if it fails - it just means it's not aligned
  });
};

// Fetch token metadata
export const useTokenMetadata = (mint: string) => {
  return useQuery({
    queryKey: tokenKeys.metadata(mint),
    queryFn: () => getTokenMetadata(mint),
    enabled: !!mint,
    staleTime: 5 * 60 * 1000,
  });
};

// Fetch token price
export const useTokenPrice = (mint: string) => {
  return useQuery({
    queryKey: tokenKeys.price(mint),
    queryFn: () => fetchTokenPrice(mint),
    enabled: !!mint,
    staleTime: 60000,
    retry: 1,
  });
};

// Fetch token info (name and symbol)
export const useTokenInfo = (mint: string) => {
  return useQuery({
    queryKey: ['token-info', mint],
    queryFn: () => getTokenInfo(mint),
    enabled: !!mint,
    staleTime: 5 * 60 * 1000,
  });
};

// Fetch claimant data
export const useClaimantData = (distributorId: string, walletAddress?: string) => {
  return useQuery({
    queryKey: claimantKeys.detail(distributorId, walletAddress || ''),
    queryFn: async () => {
      if (!walletAddress) return null;
      return fetchClaimantData(distributorId, walletAddress);
    },
    enabled: !!distributorId && !!walletAddress,
    staleTime: 30000,
    retry: false,
    meta: {
      suppressError: true
    },
  });
};

// Search all distributors
export const useSearchDistributors = (enabled = true, adminFilter?: string) => {
  return useQuery({
    queryKey: adminFilter 
      ? [...airdropKeys.lists(), 'admin', adminFilter]
      : airdropKeys.lists(),
    queryFn: async () => {
      const client = createDistributorClient();
      
      if (adminFilter) {
        return await client.searchDistributors({
          admin: adminFilter
        });
      }
      
      return await client.searchDistributors({});
    },
    enabled,
    staleTime: 60000,
  });
};

// Search distributors where user is eligible
export const useUserEligibleAirdrops = (walletAddress?: string, enabled = true) => {
  return useQuery({
    queryKey: walletAddress 
      ? [...airdropKeys.lists(), 'eligible', walletAddress]
      : [...airdropKeys.lists(), 'eligible', 'none'],
    queryFn: async () => {
      if (!walletAddress) {
        throw new Error('Wallet address required');
      }
      
      const client = createDistributorClient();
      const allDistributors = await client.searchDistributors({});
      
      const eligibleChecks = await Promise.allSettled(
        allDistributors.map(async (item) => {
          try {
            const claimantData = await fetchClaimantData(
              item.publicKey.toString(),
              walletAddress
            );
            return claimantData ? item : null;
          } catch (error) {
            return null;
          }
        })
      );
      
      return eligibleChecks
        .filter((result): result is PromiseFulfilledResult<any> => 
          result.status === 'fulfilled' && result.value !== null
        )
        .map(result => result.value);
    },
    enabled: enabled && !!walletAddress,
    staleTime: 60000,
    retry: false,
  });
};

// Claim airdrop mutation
export const useClaimAirdrop = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      distributorId,
      amountUnlocked,
      amountLocked,
      claimableAmount,
      proof,
    }: {
      distributorId: string;
      amountUnlocked: BN;
      amountLocked: BN;
      claimableAmount: BN;
      proof: number[][];
    }) => {
      const client = createDistributorClient();
      
      const claimData = {
        id: distributorId,
        amountUnlocked,
        amountLocked,
        claimableAmount,
        proof,
      };

      try {
        return await client.claim(claimData, {
          invoker: window.solana as any,
        });
      } catch (error: any) {
        // Extract instruction from logs
        const logs = error?.logs || [];
        let instruction = '';
        let errorCode = '';
        
        for (const log of logs) {
          if (log.includes('Program log: Instruction:')) {
            const match = log.match(/Instruction:\s*(\w+)/);
            if (match) {
              instruction = match[1];
            }
          }
          if (log.includes('Error Number:')) {
            const match = log.match(/Error Number:\s*(\d+)/);
            if (match) {
              errorCode = match[1];
            }
          }
        }
        
        // Check based on instruction type and error code
        if (instruction === 'NewClaim') {
          throw new Error('Vesting has not started yet. Please wait for the start date.');
        } else if (instruction === 'ClaimLocked' && errorCode === '6000') {
          throw new Error('All unlocked tokens have been claimed. Wait for more tokens to vest.');
        } else if (instruction === 'ClaimLocked' && errorCode === '3002') {
          throw new Error('This airdrop has already been fully claimed.');
        } else {
          throw new Error(error.message || 'An unexpected error occurred.');
        }
      }
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ 
        queryKey: airdropKeys.detail(variables.distributorId) 
      });
      queryClient.invalidateQueries({ 
        queryKey: claimantKeys.all 
      });
    }
  });
};

// Combined hook for airdrop stats
export const useAirdropStats = (distributorId: string) => {
  const { publicKey } = useWallet();
  
  const { data: distributor, isLoading: loadingDistributor, error: distributorError } = 
    useAirdropDetails(distributorId);
  
  const { data: alignedData, isLoading: loadingAligned } = 
    useAlignedDistributorData(distributorId);
  
  const { data: tokenMetadata, isLoading: loadingMetadata } = 
    useTokenMetadata(distributor?.mint.toString() || '');
  
  const { data: tokenPrice } = 
    useTokenPrice(distributor?.mint.toString() || '');
  
  const { data: tokenInfo } = 
    useTokenInfo(distributor?.mint.toString() || '');
  
  const { data: claimantData, isLoading: loadingClaimant } = 
    useClaimantData(distributorId, publicKey?.toString());

  const isLoading = loadingDistributor || loadingMetadata || loadingClaimant || loadingAligned;

  if (!distributor || !tokenMetadata) {
    return { stats: null, isLoading, error: distributorError, tokenPrice };
  }

  const unlockPeriod = distributor.unlockPeriod.toNumber();
  
  // An airdrop has vesting if unlockPeriod > 1
  const hasVesting = unlockPeriod > 1;

  // Determine type based on on-chain data
  let type: 'Vested' | 'Instant' | 'Price-Based';
  
  if (alignedData !== null && alignedData !== undefined) {
    // Price-based airdrops have an aligned distributor account
    type = 'Price-Based';
  } else if (hasVesting) {
    // Regular vesting airdrop
    type = 'Vested';
  } else {
    // Instant airdrop (no vesting)
    type = 'Instant';
  }

  const stats: AirdropStats = {
    type,
    totalRecipients: distributor.maxNumNodes.toNumber(),
    claimedRecipients: distributor.numNodesClaimed.toNumber(),
    totalAmount: distributor.maxTotalClaim.toString(),
    claimedAmount: distributor.totalAmountClaimed.toString(),
    tokenSymbol: tokenInfo?.symbol || distributor.mint.toString().substring(0, 8) + '...',
    tokenDecimals: tokenMetadata.decimals,
  };

  if (claimantData) {
    const totalUserAmount = new BN(claimantData.amountUnlocked).add(new BN(claimantData.amountLocked));
    stats.userAmount = totalUserAmount.toString();
    stats.userClaimed = claimantData.claimed || false;
  }

  return { stats, isLoading, error: distributorError, tokenPrice };
};
