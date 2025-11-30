import { PublicKey } from '@solana/web3.js';
import { createUmi } from '@metaplex-foundation/umi-bundle-defaults';
import { publicKey } from '@metaplex-foundation/umi';
import { 
  fetchMetadata, 
  mplTokenMetadata,
  findMetadataPda 
} from '@metaplex-foundation/mpl-token-metadata';
import { SolanaConfig } from '@/app/config';
import { connection } from './distributor.client';
import type { TokenMetadata, TokenInfo } from '@/types';

// Initialize Umi for Metaplex
const umi = createUmi(SolanaConfig.CLUSTER_URL).use(mplTokenMetadata());

// Get token metadata including decimals and supply
export const getTokenMetadata = async (mint: string): Promise<TokenMetadata> => {
  try {
    const mintPubkey = new PublicKey(mint);
    const accountInfo = await connection.getParsedAccountInfo(mintPubkey);
    
    if (accountInfo.value && 'parsed' in accountInfo.value.data) {
      const parsedInfo = accountInfo.value.data.parsed.info;
      return {
        decimals: parsedInfo.decimals || 9,
        supply: parsedInfo.supply || '0',
      };
    }
  } catch (error) {
    console.error('Error fetching token metadata:', error);
  }
  
  return {
    decimals: 9,
    supply: '0',
  };
};

// Get token name and symbol from Metaplex metadata
export const getTokenInfo = async (mint: string): Promise<TokenInfo | null> => {
  // Try to fetch metadata from Metaplex using PDA derivation
  try {
    const mintKey = publicKey(mint);
    const metadataPda = findMetadataPda(umi, { mint: mintKey });
    
    const metadata = await fetchMetadata(umi, metadataPda);
    
    if (metadata?.name && metadata?.symbol) {
      const name = metadata.name.replace(/\0/g, '').trim();
      const symbol = metadata.symbol.replace(/\0/g, '').trim();
      
      if (name && symbol) {
        return { name, symbol };
      }
    }
  } catch (metaplexError) {
    console.log('Metaplex metadata not available:', metaplexError instanceof Error ? metaplexError.message : metaplexError);
  }
  
  // Fallback - use mint address as identifier
  const shortMint = mint.substring(0, 8);
  return {
    name: `Unknown Token (${shortMint})`,
    symbol: shortMint.toUpperCase()
  };
};

// Search CoinGecko for a token by name or symbol
export const searchCoinGeckoId = async (tokenName: string, tokenSymbol?: string): Promise<string | null> => {
  try {
    // First try searching by token name
    let response = await fetch('https://api.coingecko.com/api/v3/search?query=' + encodeURIComponent(tokenName));
    let data = await response.json();
    
    if (data.coins && data.coins.length > 0) {
      // Try to find exact match by name or symbol
      let exactMatch = data.coins.find((coin: any) => 
        coin.name.toLowerCase() === tokenName.toLowerCase() ||
        (tokenSymbol && coin.symbol.toLowerCase() === tokenSymbol.toLowerCase())
      );
      
      if (exactMatch) {
        return exactMatch.id;
      }
    }
    
    // If no results with name, try symbol if available
    if (tokenSymbol) {
      response = await fetch('https://api.coingecko.com/api/v3/search?query=' + encodeURIComponent(tokenSymbol));
      data = await response.json();
      
      if (data.coins && data.coins.length > 0) {
        // Find exact match by symbol
        let exactMatch = data.coins.find((coin: any) => 
          coin.symbol.toLowerCase() === tokenSymbol.toLowerCase()
        );
        
        if (exactMatch) {
          return exactMatch.id;
        }
      }
    }
  } catch (error) {
    console.warn('Could not search CoinGecko:', error);
  }
  
  return null;
};

// Fetch token price from CoinGecko
export const fetchTokenPrice = async (mint: string): Promise<number | null> => {
  try {    
    // First, try to get the token name and symbol
    const tokenInfo = await getTokenInfo(mint);
    
    if (tokenInfo) {      
      // Search for the CoinGecko ID using the token name and symbol
      const coingeckoId = await searchCoinGeckoId(tokenInfo.name, tokenInfo.symbol);
      
      if (coingeckoId) {
        // Fetch price from CoinGecko
        const response = await fetch(`https://api.coingecko.com/api/v3/simple/price?ids=${coingeckoId}&vs_currencies=usd`);
        const data = await response.json();
        
        if (data[coingeckoId]?.usd) {
          return data[coingeckoId].usd;
        }
      }
    }
    
    return 0;
  } catch (error) {
    console.error('Error fetching token price:', error);
    return 0;
  }
};
