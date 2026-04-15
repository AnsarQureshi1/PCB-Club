const parseChainId = (value) => {
  if (!value) return undefined;
  const normalized = value.trim().toLowerCase();
  if (normalized.startsWith('0x')) return Number.parseInt(normalized, 16);
  const parsed = Number.parseInt(normalized, 10);
  return Number.isNaN(parsed) ? undefined : parsed;
};

const toHexChainId = (value) => `0x${Number(value).toString(16)}`;

export const web3Config = {
  rpcUrl: import.meta.env.VITE_RPC_URL?.trim() ?? 'https://evm.wirefluid.com/',
  chainId: parseChainId(import.meta.env.VITE_CHAIN_ID) || 92533,
  chainName: import.meta.env.VITE_CHAIN_NAME?.trim() || 'Wirefluid EVM',
  blockExplorerUrl: import.meta.env.VITE_BLOCK_EXPLORER_URL?.trim() ?? 'https://wirefluidscan.com/',
  auctionAddress: import.meta.env.VITE_AUCTION_ADDRESS?.trim() ?? '0x282a7aC6c3AdfAcC3641326eA1988849Df19b33A',
  nftAddress: import.meta.env.VITE_NFT_ADDRESS?.trim() ?? '0xBc33eb4cb36DC790B1ab6F066c862982BDAD569E',
  nativeCurrency: {
    name: import.meta.env.VITE_NATIVE_CURRENCY_NAME?.trim() || 'Wire',
    symbol: import.meta.env.VITE_NATIVE_CURRENCY_SYMBOL?.trim() || 'WIRE',
    decimals: Number(import.meta.env.VITE_NATIVE_CURRENCY_DECIMALS ?? '18'),
  },
};

export const walletChainParams = {
  chainId: toHexChainId(web3Config.chainId),
  chainName: web3Config.chainName,
  rpcUrls: [web3Config.rpcUrl],
  blockExplorerUrls: web3Config.blockExplorerUrl ? [web3Config.blockExplorerUrl] : [],
  nativeCurrency: web3Config.nativeCurrency,
};

export const isAddressConfigured = (value) => /^0x[a-fA-F0-9]{40}$/.test(value);

export const isRpcConfigured = Boolean(web3Config.rpcUrl);
export const isAuctionConfigured = isAddressConfigured(web3Config.auctionAddress);
export const isNftConfigured = isAddressConfigured(web3Config.nftAddress);
export const isWeb3Configured = isRpcConfigured && isAuctionConfigured;
  
