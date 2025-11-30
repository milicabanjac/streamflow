export interface AirdropStats {
  type: 'Vested' | 'Instant' | 'Price-Based';
  totalRecipients: number;
  claimedRecipients: number;
  totalAmount: string;
  claimedAmount: string;
  tokenSymbol: string;
  tokenDecimals: number;
  userAmount?: string;
  userClaimed?: boolean;
}

export interface ClaimantData {
  distributorAddress: string;
  claimant: string;
  amountUnlocked: string;
  amountLocked: string;
  proof: number[][];
  claimed: boolean;
  claimedAmount?: string;
}

export interface DistributorListItem {
  id: string;
  mint: string;
  recipients: number;
  startDate: Date;
}