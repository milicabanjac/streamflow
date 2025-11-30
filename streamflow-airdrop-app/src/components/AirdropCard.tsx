import React from 'react';
import { useAirdropName } from '@/hooks';
import type { DistributorListItem } from '@/types';

interface AirdropCardProps {
  airdrop: DistributorListItem;
  onSelectAirdrop: (distributorId: string) => void;
}

export const AirdropCard: React.FC<AirdropCardProps> = ({ airdrop, onSelectAirdrop }) => {
  const { data: airdropName } = useAirdropName(airdrop.id);

  return (
    <div
      onClick={() => onSelectAirdrop(airdrop.id)}
      className="bg-slate-800 border border-slate-700 rounded-xl p-6 cursor-pointer hover:border-indigo-500 hover:shadow-lg hover:shadow-indigo-500/20 transition-all"
    >
      <div className="flex items-start justify-between mb-4">
        <span className="text-slate-300 font-mono text-sm" title={airdrop.id}>
          {airdrop.id.substring(0, 8)}...{airdrop.id.substring(airdrop.id.length - 6)}
        </span>
        <span className="px-3 py-1 bg-indigo-500/20 text-indigo-300 rounded-full text-xs font-medium">
          {airdrop.recipients} recipients
        </span>
      </div>

      <div className="space-y-2">
        <div className="flex justify-between text-sm">
          <span className="text-slate-500">Name:</span>
          <span className="text-slate-300 font-semibold">
            {airdropName}
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-slate-500">Token:</span>
          <span className="text-slate-300 font-mono" title={airdrop.mint}>
            {airdrop.mint.substring(0, 8)}...
          </span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-slate-500">Start:</span>
          <span className="text-slate-300">
            {airdrop.startDate.toLocaleDateString()}
          </span>
        </div>
      </div>
    </div>
  );
};