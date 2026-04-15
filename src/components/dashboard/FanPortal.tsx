import React, { useMemo, useState } from 'react';
import { ArrowDownToLine, Clock3, Gavel, Sparkles, Wallet } from 'lucide-react';
import { Card } from '../ui/Card';
import { Modal } from '../ui/Modal';
import { useContract } from '../../context/ContractContext';
import { Franchise } from '../../types';
import { cn } from '../../lib/utils';

const formatEth = (value: number) => `${value.toFixed(2)} WIRE`;

const formatDeadline = (timestamp: number) =>
  new Date(timestamp).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

const getMinBid = (franchise: Franchise) =>
  franchise.highestBid === 0 ? franchise.listingPrice : franchise.highestBid + 0.01;

const getRemainingLabel = (timestamp: number) => {
  const diff = timestamp - Date.now();
  if (diff <= 0) return 'Ended';

  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return `${hours}h ${minutes}m left`;
};

export const FanPortal = () => {
  const { franchises, placeBid, withdrawRefund, pendingRefund, isConnected, connectWallet, balance } = useContract();
  const [isBidModalOpen, setIsBidModalOpen] = useState(false);
  const [selectedFranchise, setSelectedFranchise] = useState<Franchise | null>(null);
  const [bidAmount, setBidAmount] = useState('');

  const liveFranchises = useMemo(
    () =>
      franchises
        .filter((franchise) => franchise.auctionActive && franchise.auctionDeadline > Date.now())
        .sort((a, b) => a.auctionDeadline - b.auctionDeadline),
    [franchises]
  );

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-6 animate-in fade-in duration-700">
        <div className="w-20 h-20 rounded-[28px] bg-psl-green/10 flex items-center justify-center text-psl-green neon-glow-green">
          <Gavel size={40} />
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="section-title">Enter the PSL Auction Floor</h2>
          <p className="text-gray-400 max-w-md">
            Connect your wallet to bid on live franchise auctions, track your refund pool, and unlock the NFT vault after a winning close.
          </p>
        </div>
        <button
          onClick={connectWallet}
          className="bg-psl-green text-psl-dark px-8 py-4 rounded-[22px] font-bold uppercase tracking-[0.24em] hover:brightness-105 transition-all neon-glow-green flex items-center gap-2"
        >
          <Wallet size={20} />
          Connect Wallet
        </button>
      </div>
    );
  }

  const handleBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFranchise) return;

    const amount = parseFloat(bidAmount);
    if (Number.isNaN(amount) || amount < getMinBid(selectedFranchise)) {
      return;
    }

    await placeBid(selectedFranchise.id, amount);
    setIsBidModalOpen(false);
    setSelectedFranchise(null);
    setBidAmount('');
  };

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <section className="glass rounded-[36px] overflow-hidden">
        <div className="relative px-6 py-8 md:px-8 md:py-10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(122,240,181,0.18),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(116,167,255,0.18),transparent_24%)]" />
          <div className="relative grid grid-cols-1 xl:grid-cols-[1.3fr_0.8fr] gap-6 items-end">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-2 rounded-full border border-psl-green/20 bg-psl-green/10 px-3 py-1 w-fit">
                <Sparkles size={14} className="text-psl-green" />
                <span className="section-kicker">Live Franchise Bidding</span>
              </div>
              <h2 className="text-4xl md:text-5xl font-bold tracking-tight max-w-3xl">
                Bid on active PSL Teams
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-5">
                <p className="section-kicker">Wallet Balance</p>
                <p className="mt-3 text-3xl font-semibold text-psl-green">{balance} WIRE</p>
              </div>
              <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-5">
                <p className="section-kicker">Refund Pool</p>
                <p className="mt-3 text-3xl font-semibold text-psl-cyan">{pendingRefund.toFixed(2)} WIRE</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-[1.5fr_0.7fr] gap-8">
        <div className="flex flex-col gap-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="section-kicker">Contract-Driven Listings</p>
              <h3 className="text-2xl font-semibold">Active franchise auctions</h3>
            </div>
            <div className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-sm text-gray-300">
              {liveFranchises.length} live now
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {liveFranchises.map((franchise) => (
              <Card key={franchise.id} className="gap-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="section-kicker">Franchise #{franchise.id}</p>
                    <h4 className="text-xl font-semibold mt-2">{franchise.name}</h4>
                    <p className="text-sm text-gray-400 mt-1">Season {franchise.seasonId}</p>
                  </div>
                  <div className="rounded-full border border-psl-green/20 bg-psl-green/10 px-3 py-1 text-[11px] uppercase tracking-[0.22em] text-psl-green font-mono">
                    Live
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/[0.04] p-4">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-gray-400 font-mono">Listing Price</p>
                    <p className="mt-2 text-lg font-semibold">{formatEth(franchise.listingPrice)}</p>
                  </div>
                  <div className="rounded-2xl bg-white/[0.04] p-4">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-gray-400 font-mono">Highest Bid</p>
                    <p className="mt-2 text-lg font-semibold text-psl-green">{formatEth(franchise.highestBid)}</p>
                  </div>
                </div>

                <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.2em] text-gray-400 font-mono">Deadline</p>
                    <p className="mt-1 text-sm font-medium">{formatDeadline(franchise.auctionDeadline)}</p>
                  </div>
                  <div className="flex items-center gap-2 text-psl-gold text-sm">
                    <Clock3 size={16} />
                    <span>{getRemainingLabel(franchise.auctionDeadline)}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm text-gray-400">
                  <span>
                    Leading bidder:{' '}
                    <span className="text-white font-medium">
                      {franchise.highestBidder
                        ? `${franchise.highestBidder.slice(0, 6)}...${franchise.highestBidder.slice(-4)}`
                        : 'No bids yet'}
                    </span>
                  </span>
                </div>

                <button
                  onClick={() => {
                    setSelectedFranchise(franchise);
                    setBidAmount(getMinBid(franchise).toFixed(2));
                    setIsBidModalOpen(true);
                  }}
                  className="w-full bg-psl-green text-psl-dark py-3.5 rounded-[22px] font-bold uppercase tracking-[0.22em] hover:brightness-105 transition-all neon-glow-green"
                >
                  Place Bid
                </button>
              </Card>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-6">
          <Card title="Refund Pool" subtitle="withdrawRefund()">
            <div className="rounded-[24px] border border-psl-cyan/20 bg-psl-cyan/10 p-5">
              <p className="text-[11px] uppercase tracking-[0.2em] text-psl-cyan font-mono">Available for withdrawal</p>
              <p className="mt-2 text-3xl font-semibold">{pendingRefund.toFixed(2)} WIRE</p>
            </div>
            <p className="text-sm text-gray-400">
              When another user outbids you, the previous amount moves into `pendingRefunds[msg.sender]`. This panel mirrors that contract behavior.
            </p>
            <button
              onClick={withdrawRefund}
              disabled={pendingRefund === 0}
              className={cn(
                'w-full py-3.5 rounded-[22px] font-bold uppercase tracking-[0.22em] transition-all flex items-center justify-center gap-2',
                pendingRefund > 0
                  ? 'bg-psl-cyan text-psl-dark hover:brightness-105 neon-glow-blue'
                  : 'bg-white/[0.04] text-gray-500 cursor-not-allowed'
              )}
            >
              <ArrowDownToLine size={18} />
              Withdraw Refund
            </button>
          </Card>

          <Card title="How Winning Works" subtitle="closeAuction() -> mintPosition()">
            <div className="space-y-4 text-sm text-gray-300">
              <div className="rounded-2xl bg-white/[0.04] p-4">
                PCB closes the auction after the deadline. If there is a valid highest bidder, the contract mints a Franchise Position NFT.
              </div>
              <div className="rounded-2xl bg-white/[0.04] p-4">
                As soon as your wallet owns that NFT, this app routes you into the owner NFT vault screen where the minted card is displayed.
              </div>
            </div>
          </Card>
        </div>
      </div>

      <Modal
        isOpen={isBidModalOpen}
        onClose={() => setIsBidModalOpen(false)}
        title={selectedFranchise ? `Bid on ${selectedFranchise.name}` : 'Place Bid'}
      >
        <form className="flex flex-col gap-4" onSubmit={handleBid}>
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white/[0.04] p-4">
              <p className="text-[11px] uppercase tracking-[0.2em] text-gray-400 font-mono">Current highest</p>
              <p className="mt-2 text-lg font-semibold text-psl-green">
                {selectedFranchise ? formatEth(selectedFranchise.highestBid) : '--'}
              </p>
            </div>
            <div className="rounded-2xl bg-white/[0.04] p-4">
              <p className="text-[11px] uppercase tracking-[0.2em] text-gray-400 font-mono">Minimum valid bid</p>
              <p className="mt-2 text-lg font-semibold text-psl-gold">
                {selectedFranchise ? formatEth(getMinBid(selectedFranchise)) : '--'}
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="section-kicker">Bid Amount (WIRE)</label>
            <input
              type="number"
              step="0.01"
              min={selectedFranchise ? getMinBid(selectedFranchise) : 0}
              value={bidAmount}
              onChange={(e) => setBidAmount(e.target.value)}
              className="bg-white/[0.04] border border-white/10 rounded-[22px] px-4 py-3.5 text-sm focus:border-psl-green transition-colors"
              required
            />
          </div>

          <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-4 text-sm text-gray-400">
            The contract requires `msg.value` to be greater than the current highest bid or the initial listing price when no bids exist.
          </div>

          <button
            type="submit"
            className="w-full bg-psl-green text-psl-dark py-4 rounded-[22px] font-bold uppercase tracking-[0.24em] hover:brightness-105 transition-all neon-glow-green"
          >
            Confirm Bid
          </button>
        </form>
      </Modal>
    </div>
  );
};
