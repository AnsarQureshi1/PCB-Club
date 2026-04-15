import React from 'react';
import { Bell, LogOut, Menu, Wallet } from 'lucide-react';
import { useContract } from '../../context/ContractContext';

interface HeaderProps {
  onMenuClick: () => void;
}

const roleLabel: Record<string, string> = {
  owner: 'PCB Admin',
  winner: 'Franchise Owner',
  bidder: 'Auction Bidder',
};

export const Header = ({ onMenuClick }: HeaderProps) => {
  const {
    role,
    userAddress,
    isConnected,
    connectWallet,
    disconnectWallet,
    pendingRefund,
    ownerRevenue,
    chainName,
    isWalletOnSupportedNetwork,
  } = useContract();

  return (
    <header className="h-20 glass border-b border-white/5 px-4 sm:px-8 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-4 flex-1">
        <button
          onClick={onMenuClick}
          className="p-2.5 rounded-2xl hover:bg-white/5 text-gray-300 lg:hidden"
        >
          <Menu size={20} />
        </button>

        <div className="hidden sm:flex flex-col">
          <h1 className="text-lg font-semibold tracking-tight">PSL Teams Auction Suite</h1>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {isConnected && (
          <div className="hidden xl:flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2">
            <Bell size={16} className="text-psl-gold" />
            <div className="text-right">
              <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-gray-400">
                {role === 'owner' ? 'Withdrawable Revenue' : 'Pending Refund'}
              </p>
              <p className="text-sm font-semibold text-white">
                {(role === 'owner' ? ownerRevenue : pendingRefund).toFixed(2)} WIRE
              </p>
            </div>
          </div>
        )}

        <div className="hidden lg:flex items-center gap-2 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-2">
          <div className={`h-2.5 w-2.5 rounded-full ${isWalletOnSupportedNetwork ? 'bg-psl-green' : 'bg-psl-gold'}`} />
          <div className="text-right">
            <p className="text-[10px] font-mono uppercase tracking-[0.22em] text-gray-400">Wallet Network</p>
            <p className="text-sm font-semibold text-white">
              {isWalletOnSupportedNetwork ? chainName : 'Switch Required'}
            </p>
          </div>
        </div>

        {!isConnected ? (
          <button
            onClick={connectWallet}
            className="bg-psl-green text-psl-dark px-5 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-[0.22em] flex items-center gap-2 hover:brightness-105 transition-all neon-glow-green"
          >
            <Wallet size={16} />
            Connect Wallet
          </button>
        ) : (
          <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.03] px-3 py-2">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-semibold">{roleLabel[role]}</span>
              <span className="text-[10px] text-psl-mint font-mono uppercase tracking-[0.22em]">
                {userAddress.slice(0, 6)}...{userAddress.slice(-4)}
              </span>
            </div>

            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-psl-green via-psl-cyan to-psl-blue p-[1px]">
              <div className="w-full h-full rounded-2xl bg-psl-deep flex items-center justify-center font-semibold text-sm">
                {userAddress.slice(2, 4).toUpperCase()}
              </div>
            </div>

            <button
              onClick={disconnectWallet}
              className="p-2 rounded-2xl hover:bg-white/5 text-gray-400 hover:text-white transition-colors"
              aria-label="Disconnect wallet"
            >
              <LogOut size={16} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
