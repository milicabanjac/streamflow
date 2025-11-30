import React, { useState } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import BN from 'bn.js';
import { formatTokenAmount, formatUSD, calculateUSD } from '@/lib';
import { useAirdropStats, useClaimAirdrop } from '@/hooks';
import { fetchClaimantData } from '@/api';

interface AirdropDetailsProps {
  distributorId: string;
}

export const AirdropDetails: React.FC<AirdropDetailsProps> = ({ distributorId }) => {
  const { publicKey } = useWallet();
  const [claimSuccess, setClaimSuccess] = useState(false);

  const { stats, isLoading, error, tokenPrice } = useAirdropStats(distributorId);
  const { mutateAsync: claimAsync, isPending, error: claimError } = useClaimAirdrop();

  const handleClaim = async () => {
    if (!publicKey || !stats || !stats.userAmount || stats.userClaimed) {
      return;
    }

    try {
      const claimantData = await fetchClaimantData(distributorId, publicKey.toString());
      
      if (!claimantData) {
        throw new Error('Could not fetch claim data. You may not be eligible.');
      }

      const amountUnlocked = new BN(claimantData.amountUnlocked);
      const amountLocked = new BN(claimantData.amountLocked);
      const claimableAmount = amountUnlocked.add(amountLocked);

      await claimAsync({
        distributorId,
        amountUnlocked,
        amountLocked,
        claimableAmount,
        proof: claimantData.proof,
      });

      setClaimSuccess(true);
    } catch (err: any) {
      console.error('Error claiming airdrop:', err);
      throw err;
    }
  };

  if (isLoading) {
    return (
      <div className="bg-slate-800 rounded-xl p-8 text-center">
        <div className="inline-block w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-slate-400">Loading airdrop details...</p>
      </div>
    );
  }

  if (error && !stats) {
    return (
      <div className="bg-slate-800 rounded-xl p-8">
        <h3 className="text-xl font-bold text-slate-100 mb-2">Error</h3>
        <p className="text-red-400">{error.message || 'Failed to load airdrop details'}</p>
      </div>
    );
  }

  if (!stats) {
    return null;
  }

  const totalAmountFormatted = formatTokenAmount(stats.totalAmount, stats.tokenDecimals);
  const claimedAmountFormatted = formatTokenAmount(stats.claimedAmount, stats.tokenDecimals);
  const userAmountFormatted = stats.userAmount 
    ? formatTokenAmount(stats.userAmount, stats.tokenDecimals)
    : null;

  const percentClaimed = (stats.claimedRecipients / stats.totalRecipients) * 100;

  return (
    <div className="bg-slate-800 rounded-xl p-8">
      <h2 className="text-2xl font-bold text-slate-100 mb-6 pb-4 border-b border-slate-700">Airdrop Details</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="space-y-1">
          <label className="text-sm text-slate-500 font-medium">Type: </label>
          <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
            stats.type === 'Price-Based'
              ? 'bg-blue-500/20 text-blue-300'
              : stats.type === 'Vested' 
              ? 'bg-purple-500/20 text-purple-300' 
              : 'bg-green-500/20 text-green-300'
          }`}>
            {stats.type}
          </span>
        </div>

        <div className="space-y-1">
          <label className="text-sm text-slate-500 font-medium">Recipients:</label>
          <span className="text-slate-100">
            {stats.claimedRecipients} / {stats.totalRecipients} claimed
            <span className="text-slate-400 ml-1">({percentClaimed.toFixed(1)}%)</span>
          </span>
        </div>

        <div className="space-y-1">
          <label className="text-sm text-slate-500 font-medium">Total Amount:</label>
          <div className="flex flex-col">
            <span className="text-slate-100 font-mono">{totalAmountFormatted} {stats.tokenSymbol}</span>
              <span className="text-slate-400 text-sm">
                ({formatUSD(calculateUSD(stats.totalAmount, stats.tokenDecimals, tokenPrice!))})
              </span>
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-sm text-slate-500 font-medium">Claimed Amount:</label>
          <div className="flex flex-col">
            <span className="text-slate-100 font-mono">{claimedAmountFormatted} {stats.tokenSymbol}</span>
              <span className="text-slate-400 text-sm">
                ({formatUSD(calculateUSD(stats.claimedAmount, stats.tokenDecimals, tokenPrice!))})
              </span>
          </div>
        </div>

        {publicKey && (
          <div className="space-y-1 md:col-span-2 bg-slate-700/50 p-4 rounded-lg border border-slate-600">
            <label className="text-sm text-slate-500 font-medium">Your Allocation: </label>
            {userAmountFormatted ? (
              <div className="flex flex-col">
                <span className="text-indigo-300 font-mono text-lg font-semibold">{userAmountFormatted} {stats.tokenSymbol}</span>
                {stats.userAmount && (
                  <span className="text-slate-400 text-sm">
                    ({formatUSD(calculateUSD(stats.userAmount, stats.tokenDecimals, tokenPrice!))})
                  </span>
                )}
              </div>
            ) : (
              <span className="text-red-400">Not eligible</span>
            )}
          </div>
        )}
      </div>

      {publicKey && userAmountFormatted && (
        <div className="space-y-4 pt-4 border-t border-slate-700">
          {claimSuccess && (
            <div className="bg-green-500/20 border border-green-500/50 text-green-300 p-4 rounded-lg">
              Claim successful! Check your wallet.
            </div>
          )}
          
          {claimError && (
            <div className="bg-red-500/20 border border-red-500/50 text-red-300 p-4 rounded-lg">
               {claimError.message || 'Failed to claim airdrop'}
            </div>
          )}

          {!stats.userClaimed && !claimSuccess && (
            <button 
              onClick={handleClaim} 
              disabled={isPending}
              className="w-full py-3 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 disabled:from-slate-600 disabled:to-slate-700 disabled:cursor-not-allowed text-white font-semibold rounded-lg transition-all shadow-lg hover:shadow-xl"
            >
              {isPending ? 'Claiming...' : 'Claim Airdrop'}
            </button>
          )}
        </div>
      )}

    </div>
  );
};
