import React from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { useSearchDistributors, useUserEligibleAirdrops } from '@/hooks';
import type { DistributorListItem } from '@/types';
import { AirdropCard } from './AirdropCard';

interface AirdropListProps {
  onSelectAirdrop: (distributorId: string) => void;
}

export const AirdropList: React.FC<AirdropListProps> = ({ onSelectAirdrop }) => {
  const { publicKey } = useWallet();
  const walletAddress = publicKey?.toString();

  const allAirdropsQuery = useSearchDistributors(!walletAddress);
  const userAirdropsQuery = useUserEligibleAirdrops(walletAddress, !!walletAddress);

  const { data: result, isLoading, error, refetch } = walletAddress 
    ? userAirdropsQuery 
    : allAirdropsQuery;

  const airdrops: DistributorListItem[] = result ? result.map((item: any) => {
  const distributor = item.account;

    return {
      id: item.publicKey.toString(),
      mint: distributor.mint.toString(),
      recipients: distributor.maxNumNodes.toNumber(),
      startDate: new Date(distributor.startTs.toNumber() * 1000),
    };
  }).sort((a, b) => b.startDate.getTime() - a.startDate.getTime()) : [];

  if (isLoading) {
    return (
      <div className="bg-slate-800 rounded-xl p-8 text-center">
        <div className="inline-block w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="mt-4 text-slate-400">Loading airdrops...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-slate-800 rounded-xl p-8 text-center">
        <p className="text-red-400 mb-4">{error.message || 'Failed to load airdrops'}</p>
        <button
          onClick={() => refetch()}
          className="px-6 py-2 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg transition-colors"
        >
          Retry
        </button>
      </div>
    );
  }

  if (airdrops.length === 0) {
    return (
      <div className="bg-slate-800 rounded-xl p-8 text-center">
        {walletAddress ? (
          <>
            <p className="text-slate-300 mb-2">You don't have any eligible airdrops.</p>
            <p className="text-slate-500 text-sm">Check back later or ask admins to add you to an airdrop.</p>
          </>
        ) : (
          <>
            <p className="text-slate-300 mb-2">No airdrops found on devnet.</p>
            <p className="text-slate-500 text-sm">
              Create an airdrop at{' '}
              <a
                href="https://app.streamflow.finance/airdrops"
                target="_blank"
                rel="noopener noreferrer"
                className="text-indigo-400 hover:text-indigo-300"
              >
                app.streamflow.finance
              </a>
            </p>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold text-slate-100">
            {walletAddress ? 'Your Eligible Airdrops' : 'All Airdrops'} ({airdrops.length})
          </h3>
          {walletAddress && (
            <p className="text-slate-400 text-sm mt-1">Showing airdrops you're eligible to claim</p>
          )}
        </div>
        <button
          onClick={() => refetch()}
          className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg transition-colors text-sm"
        >
          Refresh List
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {airdrops.map((airdrop) => (
          <AirdropCard
            key={airdrop.id}
            airdrop={airdrop}
            onSelectAirdrop={onSelectAirdrop}
          />
        ))}
      </div>
    </div>
  );
};
