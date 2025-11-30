import { StreamflowConfig } from '@/app/config';
import type { ClaimantData } from '@/types';

// Fetch airdrop name
export const fetchAirdropName = async (distributorId: string): Promise<string | null> => {
  try {
    const url = `${StreamflowConfig.API_BASE_URL}/airdrops/${distributorId}`;
    
    const response = await fetch(url);
    
    if (!response.ok) {
      console.error(`Failed to fetch airdrop metadata: ${response.statusText}`);
      return null;
    }
    
    const data = await response.json();
    
    return data?.name;
  } catch (error) {
    console.error('Error fetching airdrop metadata:', error);
    return null;
  }
};

// Fetch claimant data for a specific wallet
export const fetchClaimantData = async (
  distributorId: string,
  walletAddress: string
): Promise<ClaimantData | null> => {
  const response = await fetch(
    `${StreamflowConfig.API_BASE_URL}/airdrops/${distributorId}/claimants/${walletAddress}`
  );
  
  if (!response.ok) {
    if (response.status === 404) {
      // User not eligible - return null silently
      return null;
    }
    console.error(`Failed to fetch claimant data: ${response.statusText}`);
    return null;
  }
  
  try {
    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error parsing claimant data:', error);
    return null;
  }
};