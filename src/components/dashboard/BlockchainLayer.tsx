import React from 'react';
import { ArrowRightLeft, ChevronRight, Database, Wallet } from 'lucide-react';
import { motion } from 'motion/react';
import { cn } from '../../lib/utils';
import { Card } from '../ui/Card';
import { useContract } from '../../context/ContractContext';

const methodLabels = [
  'read: getFranchise(uint256)',
  'read: getLeadingBid(uint256)',
  'read: pendingRefunds(address)',
  'write: bid(uint256)',
  'write: withdrawRefund()',
  'write: closeAuction(uint256)',
];

export const BlockchainLayer = () => {
  const { transactions, isConnected, connectWallet, auctionAddress, nftAddress, blockExplorerUrl, chainName } = useContract();
  const [gasPrice, setGasPrice] = React.useState(12);

  React.useEffect(() => {
    const interval = setInterval(() => {
      setGasPrice((prev) => Math.max(8, Math.min(45, prev + (Math.random() > 0.5 ? 1 : -1))));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  if (!isConnected) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-6 animate-in fade-in duration-700">
        <div className="w-20 h-20 rounded-[28px] bg-psl-gold/10 flex items-center justify-center text-psl-gold neon-glow-gold">
          <Database size={40} />
        </div>
        <div className="flex flex-col gap-2">
          <h2 className="section-title">Connect to inspect on-chain activity</h2>
          <p className="text-gray-400 max-w-md">
            Review auction lifecycle events, simulated transaction history, and the core contract methods reflected in the UI.
          </p>
        </div>
        <button
          onClick={connectWallet}
          className="bg-psl-gold text-psl-dark px-8 py-4 rounded-[22px] font-bold uppercase tracking-[0.24em] hover:brightness-105 transition-all neon-glow-gold flex items-center gap-2"
        >
          <Wallet size={20} />
          Connect Wallet
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <section className="glass rounded-[36px] p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <p className="section-kicker">Transparency Layer</p>
            <h1 className="section-title mt-2">Contract event stream and method surface</h1>
            <p className="text-gray-400 mt-3 max-w-2xl">
              This panel aligns with the provided contracts: franchise reads, leading bids, refunds, auction closure, and NFT mint follow-through.
            </p>
          </div>
          <div className="flex items-center gap-4 bg-psl-green/10 border border-psl-green/20 px-4 py-2 rounded-[18px] w-fit">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-psl-green animate-pulse" />
              <span className="text-xs font-mono text-psl-green uppercase tracking-[0.22em]">Network Ready</span>
            </div>
            <div className="w-px h-4 bg-psl-green/20" />
            <span className="text-xs font-mono text-gray-400 uppercase tracking-[0.2em]">{chainName} · {gasPrice} Gwei</span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-[1.2fr_0.8fr] gap-6">
        <Card title="Transaction History" subtitle="recent app activity">
          <div className="overflow-x-auto mt-2 -mx-4 sm:mx-0">
            <div className="inline-block min-w-full align-middle px-4 sm:px-0">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5">
                    <th className="pb-4 text-[10px] text-gray-500 font-mono uppercase whitespace-nowrap pr-4">Type</th>
                    <th className="pb-4 text-[10px] text-gray-500 font-mono uppercase whitespace-nowrap pr-4">User</th>
                    <th className="pb-4 text-[10px] text-gray-500 font-mono uppercase whitespace-nowrap pr-4">Details</th>
                    <th className="pb-4 text-[10px] text-gray-500 font-mono uppercase whitespace-nowrap pr-4 hidden sm:table-cell">Hash</th>
                    <th className="pb-4 text-[10px] text-gray-500 font-mono uppercase whitespace-nowrap hidden md:table-cell">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="group hover:bg-white/5 transition-colors">
                      <td className="py-4 pr-4 whitespace-nowrap">
                        <span
                          className={cn(
                            'px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-[0.2em]',
                            tx.type === 'bid'
                              ? 'bg-psl-green/20 text-psl-green'
                              : tx.type === 'refund' || tx.type === 'revenue'
                                ? 'bg-psl-blue/20 text-psl-blue'
                                : tx.type === 'mint'
                                  ? 'bg-psl-gold/20 text-psl-gold'
                                  : 'bg-white/[0.08] text-gray-300'
                          )}
                        >
                          {tx.type}
                        </span>
                      </td>
                      <td className="py-4 pr-4 text-xs font-mono text-gray-300 whitespace-nowrap">
                        {tx.user.length > 10 ? `${tx.user.slice(0, 6)}...${tx.user.slice(-4)}` : tx.user}
                      </td>
                      <td className="py-4 pr-4 text-xs font-medium">{tx.details}</td>
                      <td className="py-4 pr-4 text-xs font-mono text-psl-blue whitespace-nowrap hidden sm:table-cell">{tx.hash}</td>
                      <td className="py-4 text-[10px] text-gray-500 font-mono whitespace-nowrap hidden md:table-cell">
                        {new Date(tx.timestamp).toLocaleTimeString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>

        <div className="flex flex-col gap-6">
          <Card title="Contract Methods" subtitle="ui-aligned endpoints">
            <div className="flex flex-col gap-3">
              <div className="rounded-[22px] border border-white/10 bg-white/[0.04] p-4 text-xs font-mono text-gray-300 break-all">
                Auction: {auctionAddress || 'Not configured'}
              </div>
              <div className="rounded-[22px] border border-white/10 bg-white/[0.04] p-4 text-xs font-mono text-gray-300 break-all">
                NFT: {nftAddress || 'Resolved from auction at runtime'}
              </div>
              {methodLabels.map((label) => {
                const isWrite = label.startsWith('write');
                return (
                  <button
                    key={label}
                    className={cn(
                      'w-full flex items-center justify-between p-4 rounded-[22px] border transition-all group',
                      isWrite
                        ? 'bg-psl-blue/10 border-psl-blue/20 hover:bg-psl-blue/15'
                        : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08]'
                    )}
                  >
                    <span className={cn('text-xs font-semibold', isWrite ? 'text-psl-blue' : 'text-white')}>{label}</span>
                    {isWrite ? <ArrowRightLeft size={14} className="text-psl-blue" /> : <ChevronRight size={14} className="text-gray-400" />}
                  </button>
                );
              })}
            </div>
          </Card>

          <Card title="Network Pulse" subtitle="visual heartbeat">
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-400">Settlement health</span>
                <span className="text-xs font-mono font-bold">Stable</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-400">Avg. confirmation</span>
                <span className="text-xs font-mono font-bold">12.4s</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-400">Mint pipeline</span>
                <span className="text-xs font-mono font-bold">Ready</span>
              </div>
              <div className="w-full h-2 bg-white/5 rounded-full overflow-hidden mt-2">
                <motion.div
                  animate={{ x: [-100, 400] }}
                  transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
                  className="w-24 h-full bg-psl-green shadow-[0_0_12px_rgba(122,240,181,0.9)]"
                />
              </div>
              {blockExplorerUrl && (
                <a
                  href={blockExplorerUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-psl-blue hover:underline"
                >
                  Open block explorer
                </a>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};
