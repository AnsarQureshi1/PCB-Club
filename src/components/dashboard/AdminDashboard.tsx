import React, { useMemo, useState } from 'react';
import { CalendarClock, Coins, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '../ui/Card';
import { StatCard } from '../ui/StatCard';
import { useContract } from '../../context/ContractContext';

const formatEth = (value: number) => `${value.toFixed(2)} WIRE`;

const toDateInputValue = (date: Date) => {
  const pad = (num: number) => String(num).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
};

export const AdminDashboard = () => {
  const {
    franchises,
    createFranchise,
    updateFranchise,
    deleteFranchise,
    closeAuction,
    withdrawOwnerRevenue,
    ownerRevenue,
    isConnected,
    connectWallet,
    role,
  } = useContract();

  const [newFranchiseName, setNewFranchiseName] = useState('');
  const [seasonId, setSeasonId] = useState('10');
  const [listingPrice, setListingPrice] = useState('1.50');
  const [deadline, setDeadline] = useState(toDateInputValue(new Date(Date.now() + 24 * 60 * 60 * 1000)));

  const liveAuctions = useMemo(
    () => franchises.filter((franchise) => franchise.auctionActive),
    [franchises]
  );

  if (!isConnected || role !== 'owner') {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-6 animate-in fade-in duration-700">
        <div className="w-20 h-20 rounded-[28px] bg-psl-green/10 flex items-center justify-center text-psl-green neon-glow-green">
          <ShieldCheck size={40} />
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="section-title">Authorized PCB access required</h2>
          <p className="text-gray-400 max-w-md">
            This workspace controls `createFranchise`, `updateFranchise`, `deleteFranchise`, `closeAuction`, and owner revenue withdrawal.
          </p>
        </div>
        <button
          onClick={connectWallet}
          className="bg-psl-green text-psl-dark px-8 py-4 rounded-[22px] font-bold uppercase tracking-[0.24em] hover:brightness-105 transition-all neon-glow-green flex items-center gap-2"
        >
          <Plus size={20} />
          Connect Admin Wallet
        </button>
      </div>
    );
  }

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await createFranchise(newFranchiseName, Number(seasonId), Number(listingPrice), deadline);
    setNewFranchiseName('');
    setSeasonId('10');
    setListingPrice('1.50');
    setDeadline(toDateInputValue(new Date(Date.now() + 24 * 60 * 60 * 1000)));
  };

  const totalBidVolume = franchises.reduce((sum, franchise) => sum + franchise.highestBid, 0);
  const mintedCount = franchises.filter((franchise) => franchise.minted).length;

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <section className="glass rounded-[36px] p-6 md:p-8">
        <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-6">
          <div>
            <p className="section-kicker">Admin Contract Console</p>
            <h1 className="section-title mt-2">Manage auctions from franchise creation to NFT mint</h1>
            <p className="text-gray-400 mt-3 max-w-2xl">
              This screen matches the auction contract lifecycle: create listings with season, floor price, and deadline, extend deadlines, delete empty auctions, and close ended auctions into minted NFT positions.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={withdrawOwnerRevenue}
              className="bg-white/[0.04] border border-white/10 px-6 py-3.5 rounded-[22px] text-sm font-bold uppercase tracking-[0.22em] flex items-center gap-2 hover:bg-white/[0.08] transition-all justify-center"
            >
              <Coins size={18} className="text-psl-gold" />
              Withdraw Revenue
            </button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-[1.15fr_0.85fr] gap-6">
        <Card title="Create Franchise" subtitle="createFranchise(name, seasonId, listingPrice, deadline)">
          <form className="flex flex-col gap-5" onSubmit={handleCreate}>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="section-kicker">Franchise Name</label>
                <input
                  type="text"
                  value={newFranchiseName}
                  onChange={(e) => setNewFranchiseName(e.target.value)}
                  placeholder="e.g. Quetta Gladiators"
                  className="bg-white/[0.04] border border-white/10 rounded-[22px] px-4 py-3.5 text-sm focus:border-psl-green transition-colors"
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="section-kicker">Season ID</label>
                <input
                  type="number"
                  value={seasonId}
                  onChange={(e) => setSeasonId(e.target.value)}
                  className="bg-white/[0.04] border border-white/10 rounded-[22px] px-4 py-3.5 text-sm focus:border-psl-green transition-colors"
                  min="1"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-2">
                <label className="section-kicker">Listing Price (WIRE)</label>
                <input
                  type="number"
                  step="0.01"
                  value={listingPrice}
                  onChange={(e) => setListingPrice(e.target.value)}
                  className="bg-white/[0.04] border border-white/10 rounded-[22px] px-4 py-3.5 text-sm focus:border-psl-green transition-colors"
                  min="0.01"
                  required
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className="section-kicker">Auction Deadline</label>
                <input
                  type="datetime-local"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="bg-white/[0.04] border border-white/10 rounded-[22px] px-4 py-3.5 text-sm focus:border-psl-green transition-colors"
                  required
                />
              </div>
            </div>

            <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-4 text-sm text-gray-400">
              This form uses every input required by the contract: `name`, `seasonId`, `listingPrice`, and `deadline`. Submitting creates a live auction immediately.
            </div>

            <button
              type="submit"
              className="w-full md:w-auto bg-psl-green text-psl-dark px-6 py-4 rounded-[22px] font-bold uppercase tracking-[0.24em] hover:brightness-105 transition-all neon-glow-green flex items-center justify-center gap-2"
            >
              <Plus size={18} />
              Create Franchise Auction
            </button>
          </form>
        </Card>

        <Card title="Creation Guide" subtitle="admin workflow">
          <div className="flex flex-col gap-4">
            <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-4">
              <p className="text-sm font-semibold text-white">Step 1</p>
              <p className="mt-2 text-sm text-gray-400">Enter the franchise name exactly as you want it stored on-chain. The contract enforces name uniqueness.</p>
            </div>
            <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-4">
              <p className="text-sm font-semibold text-white">Step 2</p>
              <p className="mt-2 text-sm text-gray-400">Set the season ID and listing price. The first valid bid must be greater than the listing price.</p>
            </div>
            <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-4">
              <p className="text-sm font-semibold text-white">Step 3</p>
              <p className="mt-2 text-sm text-gray-400">Choose a future deadline. After it passes, PCB can close the auction and mint the NFT to the winning bidder.</p>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Live Auctions" value={String(liveAuctions.length)} trend="Active" icon={CalendarClock} color="bg-psl-green" />
        <StatCard label="Bid Volume" value={formatEth(totalBidVolume)} trend="+18%" icon={Coins} color="bg-psl-blue" />
        <StatCard label="Minted NFTs" value={String(mintedCount)} trend="Settled" icon={ShieldCheck} color="bg-psl-gold" />
        <StatCard label="Owner Revenue" value={formatEth(ownerRevenue)} trend="+9%" icon={Plus} color="bg-psl-cyan" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_0.8fr] gap-6">
        <Card title="Auction Performance" subtitle="highestBid by franchise">
          <div className="h-[320px] w-full mt-4">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={franchises}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" vertical={false} />
                <XAxis dataKey="name" stroke="#ffffff70" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#ffffff70" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip
                  cursor={{ fill: '#ffffff08' }}
                  contentStyle={{
                    backgroundColor: '#0d1b2d',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '18px',
                    color: '#fff',
                  }}
                />
                <Bar dataKey="highestBid" radius={[10, 10, 0, 0]}>
                  {franchises.map((franchise) => (
                    <Cell
                      key={franchise.id}
                      fill={franchise.minted ? '#f3c969' : franchise.auctionActive ? '#7af0b5' : '#74a7ff'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Live Admin Actions" subtitle="updateFranchise() / closeAuction()">
          <div className="flex flex-col gap-4">
            {liveAuctions.map((franchise) => {
              const suggestedDeadline = toDateInputValue(new Date(franchise.auctionDeadline + 6 * 60 * 60 * 1000));
              const canClose = Date.now() >= franchise.auctionDeadline;

              return (
                <div key={franchise.id} className="rounded-[24px] border border-white/10 bg-white/[0.03] p-4 flex flex-col gap-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="section-kicker">Franchise #{franchise.id}</p>
                      <h4 className="text-lg font-semibold mt-2">{franchise.name}</h4>
                    </div>
                    <span className="rounded-full border border-psl-green/20 bg-psl-green/10 px-3 py-1 text-[11px] uppercase tracking-[0.2em] font-mono text-psl-green">
                      Live
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-2xl bg-white/[0.04] p-3">
                      <p className="text-gray-400">Highest bid</p>
                      <p className="mt-1 font-semibold text-psl-green">{formatEth(franchise.highestBid)}</p>
                    </div>
                    <div className="rounded-2xl bg-white/[0.04] p-3">
                      <p className="text-gray-400">Deadline</p>
                      <p className="mt-1 font-semibold">{new Date(franchise.auctionDeadline).toLocaleString()}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      onClick={() => updateFranchise(franchise.id, suggestedDeadline)}
                      className="w-full bg-white/[0.04] border border-white/10 py-3 rounded-[20px] text-[11px] font-bold uppercase tracking-[0.22em] hover:bg-white/[0.08] transition-all"
                    >
                      Extend 6 Hours
                    </button>
                    <button
                      onClick={() => closeAuction(franchise.id)}
                      disabled={!canClose}
                      className="w-full bg-psl-blue text-psl-dark py-3 rounded-[20px] text-[11px] font-bold uppercase tracking-[0.22em] hover:brightness-105 transition-all disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      {canClose ? 'Close Auction' : 'Deadline Not Reached'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {franchises.map((franchise) => {
          const isDeletable = franchise.auctionActive && franchise.highestBid === 0;
          return (
            <Card key={franchise.id} className="gap-5">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="section-kicker">Season {franchise.seasonId}</p>
                  <h4 className="text-xl font-semibold mt-2">{franchise.name}</h4>
                </div>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] uppercase tracking-[0.2em] font-mono text-gray-300">
                  {franchise.minted ? 'Minted' : franchise.auctionActive ? 'Auction Active' : 'Closed'}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl bg-white/[0.04] p-4">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-gray-400 font-mono">Listing price</p>
                  <p className="mt-2 font-semibold">{formatEth(franchise.listingPrice)}</p>
                </div>
                <div className="rounded-2xl bg-white/[0.04] p-4">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-gray-400 font-mono">Highest bid</p>
                  <p className="mt-2 font-semibold text-psl-green">{formatEth(franchise.highestBid)}</p>
                </div>
              </div>

              <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-4 text-sm text-gray-400">
                Auction deadline: <span className="text-white">{new Date(franchise.auctionDeadline).toLocaleString()}</span>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => updateFranchise(franchise.id, toDateInputValue(new Date(franchise.auctionDeadline + 24 * 60 * 60 * 1000)))}
                  className="flex-1 bg-white/[0.04] border border-white/10 py-3 rounded-[20px] text-[11px] font-bold uppercase tracking-[0.22em] hover:bg-white/[0.08] transition-all"
                >
                  Extend 1 Day
                </button>
                <button
                  onClick={() => deleteFranchise(franchise.id)}
                  disabled={!isDeletable}
                  className="px-4 bg-white/[0.04] border border-white/10 rounded-[20px] hover:bg-red-500/10 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  aria-label="Delete franchise"
                >
                  <Trash2 size={18} className="text-red-300" />
                </button>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
