import { Franchise, Proposal, Venue, Transaction } from '../types';

const now = Date.now();
const hour = 60 * 60 * 1000;

export const MOCK_FRANCHISES: Franchise[] = [
  {
    id: '1',
    name: 'Lahore Qalandars',
    seasonId: 10,
    auctionActive: true,
    minted: false,
    listingPrice: 1.5,
    auctionDeadline: now + 18 * hour,
    highestBid: 2.4,
    highestBidder: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    tokenId: null,
  },
  {
    id: '2',
    name: 'Karachi Kings',
    seasonId: 10,
    auctionActive: true,
    minted: false,
    listingPrice: 1.8,
    auctionDeadline: now + 26 * hour,
    highestBid: 3.05,
    highestBidder: '0x3A2f6cD11013AA1f03A9B6D87eD31B9307cA1B4D',
    tokenId: null,
  },
  {
    id: '3',
    name: 'Islamabad United',
    seasonId: 9,
    auctionActive: false,
    minted: true,
    listingPrice: 1.35,
    auctionDeadline: now - 20 * hour,
    highestBid: 2.85,
    highestBidder: '0x88A39b052d477CfdE47600a7C9950a441Ce61cb4',
    tokenId: 1,
  },
];

export const MOCK_PROPOSALS: Proposal[] = Array.from({ length: 20 }, (_, i) => ({
  id: `prop-${i + 1}`,
  investor: [
    'Hashoo Group',
    'Engro Corp',
    'Lucky Cement',
    'JS Bank',
    'Arif Habib Group',
    'Systems Ltd',
    'TRG Pakistan',
    'Interloop',
    'Fatima Group',
    'Hubco',
  ][i % 10] + (i > 9 ? ' II' : ''),
  amount: Math.floor(Math.random() * 50000000) + 10000000,
  teamPreference: [
    'Lahore Qalandars',
    'Karachi Kings',
    'Islamabad United',
    'Peshawar Zalmi',
    'Quetta Gladiators',
    'Multan Sultans',
  ][i % 6],
  reputation: Math.floor(Math.random() * 40) + 60,
  votes: Math.floor(Math.random() * 1000),
  totalVotes: 5000,
  status: i < 8 ? 'selected' : 'pending',
}));

export const MOCK_VENUES: Venue[] = [
  { id: 'v1', name: 'Gaddafi Stadium', city: 'Lahore', image: 'https://picsum.photos/seed/lahore/800/600', votes: 1250, totalVotes: 4000 },
  { id: 'v2', name: 'National Stadium', city: 'Karachi', image: 'https://picsum.photos/seed/karachi/800/600', votes: 980, totalVotes: 4000 },
  { id: 'v3', name: 'Arbab Niaz Stadium', city: 'Peshawar', image: 'https://picsum.photos/seed/peshawar/800/600', votes: 850, totalVotes: 4000 },
  { id: 'v4', name: 'Pindi Cricket Stadium', city: 'Rawalpindi', image: 'https://picsum.photos/seed/pindi/800/600', votes: 620, totalVotes: 4000 },
  { id: 'v5', name: 'Iqbal Stadium', city: 'Faisalabad', image: 'https://picsum.photos/seed/faisalabad/800/600', votes: 300, totalVotes: 4000 },
];

export const MOCK_TRANSACTIONS: Transaction[] = [
  {
    id: 'tx-connect',
    type: 'connect',
    user: '0x88A39b052d477CfdE47600a7C9950a441Ce61cb4',
    details: 'Wallet connected to the PSL auction dApp',
    timestamp: new Date(now - 6 * hour).toISOString(),
    hash: '0xa4db89172f0d',
    gas: '0.00000 WIRE',
  },
  {
    id: 'tx-create-1',
    type: 'create',
    user: '0xf1da98dd2716a243487fbaa66fdbc0d5226735e0',
    details: 'Created Lahore Qalandars auction for season 10',
    timestamp: new Date(now - 5 * hour).toISOString(),
    hash: '0xf91241dbaf12',
    gas: '0.00062 WIRE',
  },
  {
    id: 'tx-bid-1',
    type: 'bid',
    user: '0x71C7656EC7ab88b098defB751B7401B5f6d8976F',
    details: 'Placed 2.40 WIRE bid on Lahore Qalandars',
    timestamp: new Date(now - 4 * hour).toISOString(),
    hash: '0x2adf1cd872ac',
    gas: '0.00041 WIRE',
  },
  {
    id: 'tx-mint-1',
    type: 'mint',
    user: '0x88A39b052d477CfdE47600a7C9950a441Ce61cb4',
    details: 'Minted Franchise Position NFT for Islamabad United',
    timestamp: new Date(now - 3 * hour).toISOString(),
    hash: '0x7bea19f42de1',
    gas: '0.00131 WIRE',
  },
];

export const CHART_DATA = [
  { name: 'Jan', value: 420 },
  { name: 'Feb', value: 580 },
  { name: 'Mar', value: 610 },
  { name: 'Apr', value: 770 },
  { name: 'May', value: 910 },
  { name: 'Jun', value: 1080 },
];

export const TOP_VOTERS = [
  { rank: 1, user: '0x71C...976F', votes: 12500, rewards: '250 $LHQ' },
  { rank: 2, user: '0x3A2...1B4D', votes: 9800, rewards: '180 $KRK' },
  { rank: 3, user: '0x9F4...7E2C', votes: 8200, rewards: '150 $ISU' },
  { rank: 4, user: '0x1B8...3D9A', votes: 7500, rewards: '120 $PSZ' },
  { rank: 5, user: '0x5D2...9F8B', votes: 6100, rewards: '100 $MSU' },
];
