import { ethers } from 'ethers';

export const zeroAddress = ethers.ZeroAddress;

export const formatEth = (value: bigint) => Number(ethers.formatEther(value));

export const parseEth = (value: number | string) => ethers.parseEther(String(value));

export const unixToMs = (value: bigint) => Number(value) * 1000;

export const msToUnix = (value: number) => BigInt(Math.floor(value / 1000));

export const shortenAddress = (value: string) =>
  value ? `${value.slice(0, 6)}...${value.slice(-4)}` : '';

export const safeDate = (value: bigint | number | string) => {
  const timestamp = typeof value === 'bigint' ? Number(value) * 1000 : Number(value);
  return new Date(timestamp);
};

export const decodeTokenUri = (tokenUri: string) => {
  const prefix = 'data:application/json;base64,';
  if (!tokenUri.startsWith(prefix)) {
    return null;
  }

  try {
    const encoded = tokenUri.slice(prefix.length);
    const json = JSON.parse(atob(encoded)) as {
      name?: string;
      description?: string;
      image?: string;
    };
    return json;
  } catch {
    return null;
  }
};

export const explorerTxUrl = (baseUrl: string, hash: string) =>
  baseUrl ? `${baseUrl.replace(/\/$/, '')}/tx/${hash}` : '';
