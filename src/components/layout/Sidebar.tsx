import React from 'react';
import { Database, Gavel, ShieldCheck, Trophy, X } from 'lucide-react';
import { cn } from '../../lib/utils';
import { SidebarItem } from '../ui/SidebarItem';
import { View } from '../../types';
import { useContract } from '../../context/ContractContext';

interface SidebarProps {
  activeView: View;
  setActiveView: (view: View) => void;
  isOpen: boolean;
  onClose: () => void;
}

export const Sidebar = ({ activeView, setActiveView, isOpen, onClose }: SidebarProps) => {
  const { role, userAddress, isConnected, balance, connectWallet, franchises, ownedNfts } = useContract();

  const navItems = [
    { id: 'admin', label: 'Admin Console', icon: ShieldCheck, role: 'owner' },
    { id: 'fan', label: 'Auction Floor', icon: Gavel, role: 'bidder' },
    { id: 'owner', label: 'NFT Vault', icon: Trophy, role: 'winner' },
    { id: 'blockchain', label: 'On-Chain Activity', icon: Database, role: 'both' },
  ];

  const filteredNavItems = navItems.filter((item) => {
    if (item.role === 'both') return true;
    if (role === 'owner') return item.id !== 'owner';
    if (role === 'winner') return item.id !== 'admin';
    return item.role === 'bidder' || item.id === 'blockchain';
  });

  const activeCount = franchises.filter((franchise) => franchise.auctionActive).length;

  return (
    <aside
      className={cn(
        'fixed inset-y-0 left-0 z-50 w-72 glass border-r border-white/5 transition-transform duration-500 lg:relative lg:translate-x-0',
        isOpen ? 'translate-x-0' : '-translate-x-full'
      )}
    >
      <div className="flex flex-col h-full p-6">
        <div className="flex items-center justify-between mb-10">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-psl-green via-psl-cyan to-psl-blue p-[1px] neon-glow-green">
              <div className="w-full h-full rounded-2xl bg-psl-deep flex items-center justify-center text-psl-mint">
                <ShieldCheck size={24} strokeWidth={2.4} />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="text-lg font-bold tracking-tight">PCB Club</span>
              <span className="section-kicker">DAO</span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-2xl hover:bg-white/5 text-gray-400 lg:hidden"
          >
            <X size={20} />
          </button>
        </div>

        <div className="mb-6 rounded-[28px] border border-white/10 bg-white/[0.03] p-4">
          <p className="section-kicker">Live Snapshot</p>
          <div className="mt-3 grid grid-cols-2 gap-3 text-sm">
            <div>
              <p className="text-gray-400">Active auctions</p>
              <p className="text-2xl font-semibold">{activeCount}</p>
            </div>
            <div>
              <p className="text-gray-400">NFTs owned</p>
              <p className="text-2xl font-semibold">{ownedNfts.length}</p>
            </div>
          </div>
        </div>

        <nav className="flex flex-col gap-2">
          <p className="section-kicker px-4">Workspace</p>
          {filteredNavItems.map((item) => (
            <div key={item.id}>
              <SidebarItem
                icon={item.icon}
                label={item.label}
                active={activeView === item.id}
                onClick={() => setActiveView(item.id as View)}
              />
            </div>
          ))}
        </nav>

        <div className="mt-auto">
          {isConnected ? (
            <div className="rounded-[28px] border border-white/10 bg-white/[0.03] p-4 flex flex-col gap-4">
              <div>
                <p className="section-kicker">{role === 'owner' ? 'Admin Wallet' : role === 'winner' ? 'Owner Wallet' : 'Bidder Wallet'}</p>
                <p className="mt-2 text-sm font-medium break-all">{userAddress}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="rounded-2xl bg-white/[0.04] p-3">
                  <p className="text-gray-400 text-[11px] uppercase tracking-[0.2em] font-mono">Balance</p>
                  <p className="mt-1 font-semibold text-psl-green">{balance} WIRE</p>
                </div>
                <div className="rounded-2xl bg-white/[0.04] p-3">
                  <p className="text-gray-400 text-[11px] uppercase tracking-[0.2em] font-mono">Status</p>
                  <p className="mt-1 font-semibold text-psl-cyan capitalize">{role}</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-[28px] bg-white/[0.03] border border-white/10 border-dashed flex flex-col gap-3 items-center text-center">
              <div className="flex flex-col gap-1">
                <span className="section-kicker">Wallet Disconnected</span>
                <p className="text-xs text-gray-400">Connect to interact with auction, refunds, and NFT views.</p>
              </div>
              <button
                onClick={connectWallet}
                className="w-full bg-psl-green text-psl-dark py-3 rounded-2xl text-[11px] font-bold uppercase tracking-[0.24em] hover:brightness-105 transition-all"
              >
                Connect
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
