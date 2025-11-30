import React, { useState } from 'react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { AirdropDetails, AirdropList } from '@/components';

function App() {
  const [distributorId, setDistributorId] = useState('');
  const [searchMode, setSearchMode] = useState<'manual' | 'browse'>('manual');
  const [selectedAirdrop, setSelectedAirdrop] = useState<string | null>(null);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (distributorId.trim()) {
      setSelectedAirdrop(distributorId.trim());
    }
  };

  const handleSelectFromList = (id: string) => {
    setSelectedAirdrop(id);
    setDistributorId(id);
    setSearchMode('manual');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-900 text-slate-100">
      <header className="bg-slate-800 border-b border-slate-700 px-8 py-6 flex justify-between items-center flex-wrap gap-4">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-500 to-purple-600 bg-clip-text text-transparent mb-1">
            Streamflow Airdrop Viewer
          </h1>
          <p className="text-slate-400 text-sm">View and claim airdrops on Solana Devnet</p>
        </div>
        <div>
          <WalletMultiButton />
        </div>
      </header>

      <main className="flex-1 p-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex gap-4 mb-8 bg-slate-800 p-2 rounded-xl w-fit">
            <button
              className={`px-6 py-3 rounded-lg font-medium transition-all ${
                searchMode === 'manual'
                  ? 'bg-indigo-500 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              onClick={() => setSearchMode('manual')}
            >
              Search by ID
            </button>
            <button
              className={`px-6 py-3 rounded-lg font-medium transition-all ${
                searchMode === 'browse'
                  ? 'bg-indigo-500 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              onClick={() => setSearchMode('browse')}
            >
              Browse Airdrops
            </button>
          </div>

          {searchMode === 'manual' && (
            <div className="mb-8">
              <form onSubmit={handleSearch} className="flex gap-4">
                <input
                  type="text"
                  placeholder="Enter Airdrop ID (Distributor Address)"
                  value={distributorId}
                  onChange={(e) => setDistributorId(e.target.value)}
                  className="flex-1 px-4 py-3 bg-slate-800 border border-slate-700 rounded-lg text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
                <button
                  type="submit"
                  className="px-8 py-3 bg-indigo-500 hover:bg-indigo-600 text-white rounded-lg font-medium transition-colors"
                >
                  Search
                </button>
              </form>
            </div>
          )}

          {searchMode === 'browse' && (
            <AirdropList onSelectAirdrop={handleSelectFromList} />
          )}

          {selectedAirdrop && searchMode === 'manual' && (
            <div>
              <AirdropDetails distributorId={selectedAirdrop} />
            </div>
          )}
        </div>
      </main>

      <footer className="bg-slate-800 border-t border-slate-700 px-8 py-4 text-center text-slate-400 text-sm">
        <p>
          Powered by{' '}
          <a
            href="https://streamflow.finance"
            target="_blank"
            rel="noopener noreferrer"
            className="text-indigo-400 hover:text-indigo-300 transition-colors"
          >
            Streamflow
          </a>
          {' '}• Built for Solana Devnet
        </p>
      </footer>
    </div>
  );
}

export default App;
