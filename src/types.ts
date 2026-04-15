export type View = 'admin' | 'owner' | 'fan' | 'blockchain';

export type UserRole = 'owner' | 'bidder' | 'winner';

export type FranchiseStatus = 'live' | 'ended' | 'minted';

export interface Franchise {
  id: string;
  name: string;
  seasonId: number;
  auctionActive: boolean;
  minted: boolean;
  listingPrice: number;
  auctionDeadline: number;
  highestBid: number;
  highestBidder: string | null;
  tokenId: number | null;
}

export interface FranchiseNFTPosition {
  tokenId: number;
  franchiseId: string;
  franchiseName: string;
  owner: string;
  createdAt: string;
  acquisitionPrice: number;
  originalOwner?: string;
  metadataName?: string;
  description?: string;
  image?: string;
}

export interface Proposal {
  id: string;
  investor: string;
  amount: number;
  teamPreference: string;
  reputation: number;
  votes: number;
  totalVotes: number;
  status: 'pending' | 'selected' | 'rejected';
}

export interface FanToken {
  name: string;
  symbol: string;
  totalSupply: number;
  price: number;
  holders: number;
  sold: number;
}

export interface Venue {
  id: string;
  name: string;
  city: string;
  image: string;
  votes: number;
  totalVotes: number;
}

export interface Transaction {
  id: string;
  type:
    | 'create'
    | 'update'
    | 'delete'
    | 'bid'
    | 'close'
    | 'mint'
    | 'refund'
    | 'revenue'
    | 'connect';
  user: string;
  details: string;
  timestamp: string;
  hash: string;
  gas: string;
}
