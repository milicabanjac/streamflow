import React from 'react';
import { QueryClientProvider } from './QueryClientProvider';
import { WalletProvider } from './WalletProvider';

interface AppProviderProps {
  children: React.ReactNode;
}

export const AppProvider: React.FC<AppProviderProps> = ({ children }) => {
  return (
    <QueryClientProvider>
      <WalletProvider>
        {children}
      </WalletProvider>
    </QueryClientProvider>
  );
};
