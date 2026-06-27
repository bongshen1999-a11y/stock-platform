import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { db, Trade, Holding } from '../lib/firebase';
import { collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore';
import {
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Activity,
  TrendingUp,
} from 'lucide-react';

const CRYPTO_PRICES = [
  { symbol: 'BTC', name: 'Bitcoin', price: 67432.50, change24h: 2.34 },
  { symbol: 'ETH', name: 'Ethereum', price: 3521.20, change24h: 1.56 },
  { symbol: 'SOL', name: 'Solana', price: 172.45, change24h: -0.82 },
  { symbol: 'XRP', name: 'Ripple', price: 0.5234, change24h: 3.21 },
  { symbol: 'ADA', name: 'Cardano', price: 0.4521, change24h: -1.45 },
  { symbol: 'DOT', name: 'Polkadot', price: 7.23, change24h: 0.98 },
  { symbol: 'LINK', name: 'Chainlink', price: 14.56, change24h: 2.11 },
  { symbol: 'AVAX', name: 'Avalanche', price: 35.78, change24h: -0.34 },
];

export default function Dashboard({
  onNavigate,
  onSelectAsset,
}: {
  onNavigate: (page: 'trading' | 'portfolio') => void;
  onSelectAsset: (symbol: string) => void;
}) {
  const { user, profile } = useAuth();
  const [recentTrades, setRecentTrades] = useState<Trade[]>([]);
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      Promise.all([fetchRecentTrades(), fetchHoldings()]).finally(() =>
        setLoading(false)
      );
    }
  }, [user]);

  const fetchRecentTrades = async () => {
    const tradesRef = collection(db, 'trades');
    const q = query(
      tradesRef,
      where('userId', '==', user!.uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    );
    const snapshot = await getDocs(q);
    const trades = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Trade[];
    setRecentTrades(trades);
  };

  const fetchHoldings = async () => {
    const holdingsRef = collection(db, 'holdings');
    const q = query(
      holdingsRef,
      where('userId', '==', user!.uid),
      where('quantity', '>', 0)
    );
    const snapshot = await getDocs(q);
    const holdingsData = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Holding[];
    setHoldings(holdingsData);
  };

  const totalHoldingsValue = holdings.reduce((sum, holding) => {
    const crypto = CRYPTO_PRICES.find((c) => c.symbol === holding.symbol);
    return sum + (crypto?.price || 0) * holding.quantity;
  }, 0);

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 rounded-xl p-6 border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <Wallet className="w-8 h-8 text-emerald-400" />
            <span className="text-xs text-slate-500 bg-slate-800 px-2 py-1 rounded">
              Available
            </span>
          </div>
          <p className="text-2xl font-bold text-white">
            ${profile?.balance?.toLocaleString('en-US', { minimumFractionDigits: 2 }) || '0.00'}
          </p>
          <p className="text-slate-400 text-sm mt-1">USD Balance</p>
        </div>

        <div className="bg-slate-900 rounded-xl p-6 border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <Activity className="w-8 h-8 text-teal-400" />
            <span className="text-xs text-slate-500 bg-slate-800 px-2 py-1 rounded">
              Holdings
            </span>
          </div>
          <p className="text-2xl font-bold text-white">
            ${totalHoldingsValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-slate-400 text-sm mt-1">
            {holdings.length} Asset{holdings.length !== 1 ? 's' : ''}
          </p>
        </div>

        <div className="bg-slate-900 rounded-xl p-6 border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <TrendingUp className="w-8 h-8 text-cyan-400" />
            <span className="text-xs text-slate-500 bg-slate-800 px-2 py-1 rounded">
              Portfolio
            </span>
          </div>
          <p className="text-2xl font-bold text-white">
            $
            {(
              (profile?.balance || 0) + totalHoldingsValue
            ).toLocaleString('en-US', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-slate-400 text-sm mt-1">Total Value</p>
        </div>

        <div className="bg-slate-900 rounded-xl p-6 border border-slate-800">
          <div className="flex items-center justify-between mb-4">
            <ArrowUpRight className="w-8 h-8 text-purple-400" />
            <span className="text-xs text-slate-500 bg-slate-800 px-2 py-1 rounded">
              Activity
            </span>
          </div>
          <p className="text-2xl font-bold text-white">{recentTrades.length}</p>
          <p className="text-slate-400 text-sm mt-1">Recent Trades</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Market Prices */}
        <div className="bg-slate-900 rounded-xl border border-slate-800">
          <div className="p-4 border-b border-slate-800">
            <h2 className="text-lg font-semibold text-white">Market Prices</h2>
          </div>
          <div className="divide-y divide-slate-800">
            {CRYPTO_PRICES.map((crypto) => (
              <button
                key={crypto.symbol}
                onClick={() => {
                  onSelectAsset(crypto.symbol);
                  onNavigate('trading');
                }}
                className="w-full flex items-center justify-between p-4 hover:bg-slate-800/50 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-slate-700 to-slate-600 flex items-center justify-center">
                    <span className="text-xs font-bold text-white">
                      {crypto.symbol.slice(0, 2)}
                    </span>
                  </div>
                  <div className="text-left">
                    <p className="font-medium text-white">{crypto.symbol}</p>
                    <p className="text-sm text-slate-400">{crypto.name}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-white">
                    ${crypto.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </p>
                  <div
                    className={`flex items-center justify-end gap-1 ${
                      crypto.change24h >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {crypto.change24h >= 0 ? (
                      <ArrowUpRight className="w-3 h-3" />
                    ) : (
                      <ArrowDownRight className="w-3 h-3" />
                    )}
                    <span className="text-sm">
                      {crypto.change24h >= 0 ? '+' : ''}
                      {crypto.change24h.toFixed(2)}%
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Recent Trades */}
        <div className="bg-slate-900 rounded-xl border border-slate-800">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-white">Recent Trades</h2>
            <button
              onClick={() => onNavigate('portfolio')}
              className="text-sm text-emerald-400 hover:text-emerald-300 transition-colors"
            >
              View All
            </button>
          </div>
          <div className="divide-y divide-slate-800">
            {loading ? (
              <div className="p-8 text-center text-slate-400">Loading...</div>
            ) : recentTrades.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-slate-400 mb-2">No trades yet</p>
                <button
                  onClick={() => onNavigate('trading')}
                  className="text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  Start Trading
                </button>
              </div>
            ) : (
              recentTrades.map((trade) => (
                <div key={trade.id} className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-lg ${
                        trade.type === 'buy'
                          ? 'bg-emerald-500/10'
                          : 'bg-red-500/10'
                      }`}
                    >
                      {trade.type === 'buy' ? (
                        <ArrowUpRight className="w-4 h-4 text-emerald-400" />
                      ) : (
                        <ArrowDownRight className="w-4 h-4 text-red-400" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-white">
                        {trade.type.toUpperCase()} {trade.symbol}
                      </p>
                      <p className="text-sm text-slate-400">
                        {trade.quantity} x ${trade.price.toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p
                      className={`font-medium ${
                        trade.type === 'buy' ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {trade.type === 'buy' ? '-' : '+'}${trade.total.toLocaleString()}
                    </p>
                    <p className="text-xs text-slate-500">
                      {trade.createdAt instanceof Date
                        ? trade.createdAt.toLocaleDateString()
                        : new Date(trade.createdAt as unknown as string).toLocaleDateString()}
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
