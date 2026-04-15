import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { BrowserProvider, Contract, JsonRpcProvider, ethers } from 'ethers';
import auctionAbi from '../../auction.json';
import tokenAbi from '../../token.json';
import { web3Config, isAddressConfigured, isWeb3Configured, walletChainParams } from '../config/web3.js';
import { Franchise, FranchiseNFTPosition, Transaction, UserRole } from '../types';
import { decodeTokenUri, formatEth, msToUnix, parseEth, shortenAddress, unixToMs, zeroAddress } from '../lib/web3';

type EthereumProvider = ethers.Eip1193Provider & {
  request?: (args: { method: string; params?: unknown[] | object }) => Promise<unknown>;
  on?: (event: string, listener: (...args: unknown[]) => void) => void;
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void;
};

interface ContractContextType {
  role: UserRole;
  franchises: Franchise[];
  transactions: Transaction[];
  pendingRefund: number;
  ownerRevenue: number;
  balance: string;
  userAddress: string;
  isConnected: boolean;
  isLoading: boolean;
  error: string;
  isConfigReady: boolean;
  auctionAddress: string;
  nftAddress: string;
  chainName: string;
  blockExplorerUrl: string;
  ownedNfts: FranchiseNFTPosition[];
  walletChainId: number | null;
  isWalletOnSupportedNetwork: boolean;
  connectWallet: () => Promise<void>;
  disconnectWallet: () => void;
  refreshData: () => Promise<void>;
  createFranchise: (name: string, seasonId: number, listingPrice: number, deadline: string) => Promise<void>;
  updateFranchise: (franchiseId: string, newDeadline: string) => Promise<void>;
  deleteFranchise: (franchiseId: string) => Promise<void>;
  placeBid: (franchiseId: string, amount: number) => Promise<void>;
  withdrawRefund: () => Promise<void>;
  closeAuction: (franchiseId: string) => Promise<void>;
  withdrawOwnerRevenue: () => Promise<void>;
}

type RawFranchise = {
  id: bigint;
  name: string;
  seasonId: bigint;
  auctionActive: boolean;
  minted: boolean;
  listingPrice: bigint;
  auctionDeadline: bigint;
};

type RawPosition = {
  franchiseId: bigint;
  name: string;
  originalOwner: string;
  createdAt: bigint;
};

const ContractContext = createContext<ContractContextType | undefined>(undefined);

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

const initialContextState = {
  franchises: [] as Franchise[],
  transactions: [] as Transaction[],
  ownedNfts: [] as FranchiseNFTPosition[],
};

const getTransactionErrorMessage = (error: unknown) => {
  if (
    typeof error === 'object' &&
    error &&
    'code' in error &&
    (error as { code?: string }).code === 'BAD_DATA'
  ) {
    const method =
      'info' in error &&
      error.info &&
      typeof error.info === 'object' &&
      'method' in error.info
        ? String((error.info as { method?: string }).method)
        : 'contract read';

    return `Could not read ${method}. This usually means the auction address or RPC network is wrong, or the address is not the deployed FranchiseAuction contract.`;
  }
  if (error instanceof Error) return error.message;
  if (typeof error === 'object' && error && 'shortMessage' in error) {
    return String((error as { shortMessage: string }).shortMessage);
  }
  if (typeof error === 'object' && error && 'reason' in error) {
    return String((error as { reason: string }).reason);
  }
  return 'Transaction failed';
};

const createLocalTransaction = (type: Transaction['type'], details: string, hash: string, user: string): Transaction => ({
  id: `${hash}-${Date.now()}`,
  type,
  user,
  details,
  timestamp: new Date().toISOString(),
  hash,
  gas: 'Pending',
});

export const ContractProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const readProvider = useMemo(
    () => (web3Config.rpcUrl ? new JsonRpcProvider(web3Config.rpcUrl) : null),
    []
  );

  const [browserProvider, setBrowserProvider] = useState<BrowserProvider | null>(null);
  const [userAddress, setUserAddress] = useState('');
  const [isConnected, setIsConnected] = useState(false);
  const [balance, setBalance] = useState('0.0000');
  const [franchises, setFranchises] = useState(initialContextState.franchises);
  const [transactions, setTransactions] = useState(initialContextState.transactions);
  const [ownedNfts, setOwnedNfts] = useState(initialContextState.ownedNfts);
  const [ownerRevenue, setOwnerRevenue] = useState(0);
  const [pendingRefund, setPendingRefund] = useState(0);
  const [contractOwner, setContractOwner] = useState('');
  const [resolvedNftAddress, setResolvedNftAddress] = useState(web3Config.nftAddress);
  const [walletChainId, setWalletChainId] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const refreshLock = useRef(false);

  const role: UserRole = useMemo(() => {
    if (!userAddress) return 'bidder';
    if (contractOwner && contractOwner.toLowerCase() === userAddress.toLowerCase()) return 'owner';
    if (ownedNfts.length > 0) return 'winner';
    return 'bidder';
  }, [contractOwner, ownedNfts.length, userAddress]);

  const activeReader = readProvider;
  const isWalletOnSupportedNetwork = walletChainId === null || walletChainId === web3Config.chainId;

  const addTransaction = (type: Transaction['type'], details: string, hash: string, user = userAddress) => {
    setTransactions((prev) => [createLocalTransaction(type, details, hash, user), ...prev].slice(0, 20));
  };

  const safeContractRead = async <T,>(reader: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await reader();
    } catch (readError) {
      console.warn(readError);
      return fallback;
    }
  };

  const ensureCorrectWalletNetwork = async (provider: BrowserProvider) => {
    const network = await provider.getNetwork();
    const currentChainId = Number(network.chainId);
    setWalletChainId(currentChainId);

    if (!web3Config.chainId || currentChainId === web3Config.chainId) {
      return;
    }

    if (!window.ethereum?.request) {
      throw new Error(`Wallet is connected to chain ${currentChainId}, but ${web3Config.chainName} is required.`);
    }

    try {
      await window.ethereum.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: walletChainParams.chainId }],
      });
    } catch (switchError) {
      const code =
        typeof switchError === 'object' && switchError && 'code' in switchError
          ? Number((switchError as { code?: number }).code)
          : undefined;

      if (code === 4902) {
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [walletChainParams],
        });
      } else {
        throw switchError;
      }
    }

    const updatedNetwork = await provider.getNetwork();
    setWalletChainId(Number(updatedNetwork.chainId));
  };

  const refreshData = async (addressOverride?: string) => {
    if (!activeReader || !isWeb3Configured || refreshLock.current) {
      if (!isWeb3Configured) {
        setError('Add your RPC URL and auction contract address in the Vite env config to enable live contract data.');
      }
      return;
    }

    refreshLock.current = true;
    setIsLoading(true);
    setError('');

    try {
      const effectiveAddress = addressOverride ?? userAddress;
      const deployedCode = await activeReader.getCode(web3Config.auctionAddress);
      if (!deployedCode || deployedCode === '0x') {
        throw new Error(
          `No contract code found at ${web3Config.auctionAddress} on ${web3Config.chainName}. Check VITE_AUCTION_ADDRESS and VITE_RPC_URL.`
        );
      }

      const auctionContract = new Contract(web3Config.auctionAddress, auctionAbi, activeReader);
      const [rawFranchises, rawOwner, rawOwnerRevenue, nftFromAuction] = await Promise.all([
        auctionContract.getAllFranchises() as Promise<RawFranchise[]>,
        auctionContract.owner() as Promise<string>,
        safeContractRead(() => auctionContract.ownerRevenue() as Promise<bigint>, 0n),
        safeContractRead(() => auctionContract.nft() as Promise<string>, web3Config.nftAddress || zeroAddress),
      ]);

      const nftAddress = isAddressConfigured(web3Config.nftAddress) ? web3Config.nftAddress : nftFromAuction;
      setResolvedNftAddress(nftAddress);
      setOwnerRevenue(formatEth(rawOwnerRevenue));
      setContractOwner(rawOwner);

      const bidRows = await Promise.all(
        rawFranchises.map(async (item) => {
          const [highestBidder, highestBid] = (await auctionContract.getLeadingBid(item.id)) as [string, bigint];
          return {
            id: item.id.toString(),
            name: item.name,
            seasonId: Number(item.seasonId),
            auctionActive: item.auctionActive,
            minted: item.minted,
            listingPrice: formatEth(item.listingPrice),
            auctionDeadline: unixToMs(item.auctionDeadline),
            highestBid: formatEth(highestBid),
            highestBidder: highestBidder === zeroAddress ? null : highestBidder,
            tokenId: null,
          } satisfies Franchise;
        })
      );

      const tokenIdsByFranchise = new Map<string, number>();
      let loadedNfts: FranchiseNFTPosition[] = [];

      if (isAddressConfigured(nftAddress)) {
        const nftContract = new Contract(nftAddress, tokenAbi, activeReader);

        if (effectiveAddress) {
          const nextTokenId = Number(await nftContract.nextTokenId());
          const ownedTokenIds: bigint[] =
            nextTokenId > 0 ? await nftContract.tokensByOwner(effectiveAddress, nextTokenId) : [];

          loadedNfts = await Promise.all(
            ownedTokenIds.map(async (tokenIdValue) => {
              const tokenId = Number(tokenIdValue);
              const [position, tokenUri] = await Promise.all([
                nftContract.getPosition(tokenId) as Promise<RawPosition>,
                nftContract.tokenURI(tokenId) as Promise<string>,
              ]);

              const metadata = decodeTokenUri(tokenUri);
              const franchiseId = position.franchiseId.toString();
              tokenIdsByFranchise.set(franchiseId, tokenId);
              const franchise = bidRows.find((item) => item.id === franchiseId);

              return {
                tokenId,
                franchiseId,
                franchiseName: position.name,
                owner: effectiveAddress,
                createdAt: new Date(unixToMs(position.createdAt)).toISOString(),
                acquisitionPrice: franchise?.highestBid ?? 0,
                originalOwner: position.originalOwner,
                metadataName: metadata?.name,
                description: metadata?.description,
                image: metadata?.image,
              } satisfies FranchiseNFTPosition;
            })
          );
        }
      }

      setFranchises(
        bidRows.map((item) => ({
          ...item,
          tokenId: tokenIdsByFranchise.get(item.id) ?? null,
        }))
      );
      setOwnedNfts(loadedNfts);

      if (effectiveAddress) {
        const [refundRaw, userBalance] = await Promise.all([
          auctionContract.pendingRefunds(effectiveAddress) as Promise<bigint>,
          activeReader.getBalance(effectiveAddress),
        ]);
        setPendingRefund(formatEth(refundRaw));
        setBalance(Number(ethers.formatEther(userBalance)).toFixed(4));
      } else {
        setPendingRefund(0);
        setBalance('0.0000');
      }
    } catch (readError) {
      console.error(readError);
      setError(getTransactionErrorMessage(readError));
    } finally {
      setIsLoading(false);
      refreshLock.current = false;
    }
  };

  const ensureSigner = async () => {
    if (!window.ethereum) {
      throw new Error('MetaMask or another EVM wallet is required for write actions.');
    }

    const provider = browserProvider ?? new BrowserProvider(window.ethereum);
    if (!browserProvider) setBrowserProvider(provider);
    await ensureCorrectWalletNetwork(provider);

    const signer = await provider.getSigner();
    const address = await signer.getAddress();
    setUserAddress(address);
    setIsConnected(true);
    return { provider, signer, address };
  };

  const connectWallet = async () => {
    try {
      if (!window.ethereum) {
        throw new Error('No wallet found. Install MetaMask to connect.');
      }

      const provider = new BrowserProvider(window.ethereum);
      await provider.send('eth_requestAccounts', []);
      await ensureCorrectWalletNetwork(provider);
      const signer = await provider.getSigner();
      const address = await signer.getAddress();
      const network = await provider.getNetwork();

      setBrowserProvider(provider);
      setUserAddress(address);
      setIsConnected(true);
      setError('');

      setWalletChainId(Number(network.chainId));

      addTransaction('connect', `Wallet connected: ${shortenAddress(address)}`, `wallet-${Date.now()}`, address);
      await refreshData(address);
    } catch (connectError) {
      console.error(connectError);
      setError(getTransactionErrorMessage(connectError));
    }
  };

  const disconnectWallet = () => {
    setBrowserProvider(null);
    setUserAddress('');
    setIsConnected(false);
    setWalletChainId(null);
    setOwnedNfts([]);
    setPendingRefund(0);
    setBalance('0.0000');
  };

  const runWrite = async (
    type: Transaction['type'],
    details: string,
    callback: (auctionContract: Contract, address: string) => Promise<ethers.TransactionResponse>
  ) => {
    setIsLoading(true);
    setError('');

    try {
      const { signer, address } = await ensureSigner();
      const auctionContract = new Contract(web3Config.auctionAddress, auctionAbi, signer);
      const tx = await callback(auctionContract, address);
      addTransaction(type, details, tx.hash, address);
      await tx.wait();
      await refreshData();
    } catch (writeError) {
      console.error(writeError);
      setError(getTransactionErrorMessage(writeError));
      throw writeError;
    } finally {
      setIsLoading(false);
    }
  };

  const createFranchise = async (name: string, seasonId: number, listingPrice: number, deadline: string) =>
    runWrite('create', `Created ${name} auction`, async (auctionContract) =>
      auctionContract.createFranchise(name, BigInt(seasonId), parseEth(listingPrice), msToUnix(new Date(deadline).getTime()))
    );

  const updateFranchise = async (franchiseId: string, newDeadline: string) =>
    runWrite('update', `Updated franchise #${franchiseId} deadline`, async (auctionContract) =>
      auctionContract.updateFranchise(BigInt(franchiseId), msToUnix(new Date(newDeadline).getTime()))
    );

  const deleteFranchise = async (franchiseId: string) =>
    runWrite('delete', `Deleted franchise #${franchiseId}`, async (auctionContract) =>
      auctionContract.deleteFranchise(BigInt(franchiseId))
    );

  const placeBid = async (franchiseId: string, amount: number) =>
    runWrite('bid', `Placed ${amount.toFixed(2)} WIRE bid on franchise #${franchiseId}`, async (auctionContract) =>
      auctionContract.bid(BigInt(franchiseId), { value: parseEth(amount) })
    );

  const withdrawRefund = async () =>
    runWrite('refund', 'Withdrew pending refund', async (auctionContract) => auctionContract.withdrawRefund());

  const closeAuction = async (franchiseId: string) =>
    runWrite('close', `Closed auction for franchise #${franchiseId}`, async (auctionContract) =>
      auctionContract.closeAuction(BigInt(franchiseId))
    );

  const withdrawOwnerRevenue = async () =>
    runWrite('revenue', 'Withdrew owner revenue', async (auctionContract) => auctionContract.withdrawOwnerRevenue());

  useEffect(() => {
    const hydrateWallet = async () => {
      if (!window.ethereum) return;

      try {
        const provider = new BrowserProvider(window.ethereum);
        const accounts = (await provider.send('eth_accounts', [])) as string[];
        const network = await provider.getNetwork();
        setWalletChainId(Number(network.chainId));
        if (accounts[0]) {
          setBrowserProvider(provider);
          setUserAddress(accounts[0]);
          setIsConnected(true);
          await refreshData(accounts[0]);
        }
      } catch (walletError) {
        console.error(walletError);
      }
    };

    hydrateWallet();
  }, []);

  useEffect(() => {
    refreshData();
    const interval = window.setInterval(() => {
      refreshData();
    }, 30000);
    return () => window.clearInterval(interval);
  }, [activeReader, userAddress]);

  useEffect(() => {
    if (!window.ethereum?.on) return;

    const handleAccountsChanged = async (accounts: unknown) => {
      const next = Array.isArray(accounts) && typeof accounts[0] === 'string' ? accounts[0] : '';
      setUserAddress(next);
      setIsConnected(Boolean(next));
      if (!next) {
        setOwnedNfts([]);
        setPendingRefund(0);
        setBalance('0.0000');
      }
      await refreshData(next);
    };

    const handleChainChanged = async () => {
      if (window.ethereum?.request) {
        const chainIdHex = (await window.ethereum.request({ method: 'eth_chainId' })) as string;
        setWalletChainId(Number.parseInt(chainIdHex, 16));
      }
      await refreshData();
    };

    window.ethereum.on?.('accountsChanged', handleAccountsChanged);
    window.ethereum.on?.('chainChanged', handleChainChanged);

    return () => {
      window.ethereum?.removeListener?.('accountsChanged', handleAccountsChanged);
      window.ethereum?.removeListener?.('chainChanged', handleChainChanged);
    };
  }, [activeReader, userAddress]);

  return (
    <ContractContext.Provider
      value={{
        role,
        franchises,
        transactions,
        pendingRefund,
        ownerRevenue,
        balance,
        userAddress,
        isConnected,
        isLoading,
        error,
        isConfigReady: isWeb3Configured,
        auctionAddress: web3Config.auctionAddress,
        nftAddress: resolvedNftAddress,
        chainName: web3Config.chainName,
        blockExplorerUrl: web3Config.blockExplorerUrl,
        ownedNfts,
        walletChainId,
        isWalletOnSupportedNetwork,
        connectWallet,
        disconnectWallet,
        refreshData,
        createFranchise,
        updateFranchise,
        deleteFranchise,
        placeBid,
        withdrawRefund,
        closeAuction,
        withdrawOwnerRevenue,
      }}
    >
      {children}
    </ContractContext.Provider>
  );
};

export const useContract = () => {
  const context = useContext(ContractContext);
  if (!context) throw new Error('useContract must be used within a ContractProvider');
  return context;
};
