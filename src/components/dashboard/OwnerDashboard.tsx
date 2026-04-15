import React from 'react';
import { Award, Coins, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import { Card } from '../ui/Card';
import { StatCard } from '../ui/StatCard';
import { useContract } from '../../context/ContractContext';

const paletteById = [
  ['#7af0b5', '#1a7d5b'],
  ['#ff8ea1', '#63273a'],
  ['#74a7ff', '#1d3a74'],
  ['#f3c969', '#8f6110'],
  ['#c18cff', '#55307d'],
  ['#55d6ff', '#17637c'],
  ['#ff72d2', '#741d55'],
  ['#b4ff72', '#456b1d'],
];

const formatEth = (value: number) => `${value.toFixed(2)} WIRE`;

const shortAddress = (value: string) => `${value.slice(0, 6)}...${value.slice(-4)}`;

export const OwnerDashboard = () => {
  const { ownedNfts, userAddress, isConnected, connectWallet } = useContract();

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-6 animate-in fade-in duration-700">
        <div className="w-20 h-20 rounded-[28px] bg-psl-blue/10 flex items-center justify-center text-psl-blue neon-glow-blue">
          <Award size={40} />
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="section-title">Connect to view your NFT vault</h2>
          <p className="text-gray-400 max-w-md">
            Winners land here after the auction is closed and `mintPosition` issues the Franchise Position NFT.
          </p>
        </div>
        <button
          onClick={connectWallet}
          className="bg-psl-blue text-psl-dark px-8 py-4 rounded-[22px] font-bold uppercase tracking-[0.24em] hover:brightness-105 transition-all neon-glow-blue flex items-center gap-2"
        >
          <Wallet size={20} />
          Connect Wallet
        </button>
      </div>
    );
  }

  const totalValue = ownedNfts.reduce((sum, nft) => sum + nft.acquisitionPrice, 0);

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <section className="glass rounded-[36px] overflow-hidden">
        <div className="relative px-6 py-8 md:px-8 md:py-10">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(116,167,255,0.18),transparent_26%),radial-gradient(circle_at_bottom_right,rgba(243,201,105,0.18),transparent_26%)]" />
          <div className="relative flex flex-col xl:flex-row xl:items-end justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 rounded-full border border-psl-blue/20 bg-psl-blue/10 px-3 py-1 w-fit">
                <Sparkles size={14} className="text-psl-blue" />
                <span className="section-kicker">Winner NFT Vault</span>
              </div>
              <h1 className="section-title mt-4">Your post-win page now displays minted franchise NFTs</h1>
              <p className="text-gray-400 mt-3 max-w-2xl">
                This is the destination after winning. Each card represents the result of `closeAuction()` followed by `mintPosition()` inside the NFT contract.
              </p>
            </div>

            <div className="rounded-[28px] border border-white/10 bg-white/[0.04] p-5 min-w-[280px]">
              <p className="section-kicker">Wallet</p>
              <p className="mt-2 text-sm text-gray-300 break-all">{userAddress}</p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard label="NFTs Owned" value={String(ownedNfts.length)} trend="Winner" icon={Award} color="bg-psl-blue" />
        <StatCard label="Portfolio Value" value={formatEth(totalValue)} trend="+24%" icon={Coins} color="bg-psl-gold" />
        <StatCard label="Current Owner" value={shortAddress(userAddress)} trend="Verified" icon={ShieldCheck} color="bg-psl-green" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {ownedNfts.map((nft) => {
          const [primary, secondary] = paletteById[nft.tokenId % paletteById.length];

          return (
            <div key={nft.tokenId} className="glass rounded-[32px] overflow-hidden">
              <div
                className="relative p-6 md:p-7"
                style={{
                  background: `radial-gradient(circle at top left, ${primary}2e, transparent 30%), radial-gradient(circle at bottom right, ${secondary}50, transparent 35%)`,
                }}
              >
                <div className="rounded-[30px] border border-white/10 bg-[#08111f] overflow-hidden min-h-[420px]">
                  <div className="relative px-6 pt-6 pb-4 border-b border-white/10">
                    <div
                      className="absolute inset-x-0 top-0 h-1"
                      style={{ background: `linear-gradient(90deg, ${primary}, ${secondary})` }}
                    />
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="section-kicker">Pakistan Super League</p>
                        <h3 className="text-3xl font-bold tracking-tight mt-3">{nft.franchiseName}</h3>
                        <p className="text-sm text-gray-400 mt-2">Franchise Position NFT #{nft.tokenId}</p>
                      </div>
                      <div
                        className="w-14 h-14 rounded-[22px] flex items-center justify-center border border-white/10"
                        style={{ background: `linear-gradient(135deg, ${primary}33, ${secondary}55)` }}
                      >
                        <Award size={24} color={primary} />
                      </div>
                    </div>
                  </div>

                  <div className="p-6 flex flex-col gap-4">
                    <div className="rounded-[28px] border border-white/10 p-4 bg-black/20">
                      {nft.image ? (
                        <img
                          src={nft.image}
                          alt={nft.metadataName || nft.franchiseName}
                          className="w-full rounded-[22px] border border-white/10 bg-[#040b15] object-contain"
                        />
                      ) : (
                        <div className="rounded-[22px] border border-dashed border-white/10 p-8 text-center text-gray-400">
                          NFT image metadata not available yet.
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-2xl bg-white/[0.04] p-4">
                        <p className="text-[11px] uppercase tracking-[0.2em] text-gray-400 font-mono">Acquisition Price</p>
                        <p className="mt-2 text-lg font-semibold" style={{ color: primary }}>
                          {formatEth(nft.acquisitionPrice)}
                        </p>
                      </div>
                      <div className="rounded-2xl bg-white/[0.04] p-4">
                        <p className="text-[11px] uppercase tracking-[0.2em] text-gray-400 font-mono">Minted At</p>
                        <p className="mt-2 text-sm font-semibold">
                          {new Date(nft.createdAt).toLocaleString([], {
                            month: 'short',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                    </div>

                    {nft.description && (
                      <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-4">
                        <p className="text-[11px] uppercase tracking-[0.2em] text-gray-400 font-mono">Metadata</p>
                        <p className="mt-2 text-sm text-gray-300">{nft.description}</p>
                      </div>
                    )}

                    <div className="rounded-[24px] border border-white/10 bg-white/[0.03] p-4">
                      <p className="text-[11px] uppercase tracking-[0.2em] text-gray-400 font-mono">Current owner</p>
                      <p className="mt-2 text-sm text-white">{shortAddress(nft.owner)}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {ownedNfts.length === 0 && (
          <Card title="No NFTs yet" subtitle="Win an auction to unlock this page">
            <div className="rounded-[28px] border border-white/10 bg-white/[0.03] p-6 text-center">
              <p className="text-gray-400 max-w-md mx-auto">
                Once PCB closes an auction that you lead, the NFT contract mints your Franchise Position NFT and it appears here automatically.
              </p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
};
