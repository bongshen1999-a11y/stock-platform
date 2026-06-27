import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { db, Trade, Holding } from '../lib/firebase';
import {
  collection,
  query,
  where,
  orderBy,
  getDocs,
} from 'firebase/firestore';
import {
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  Activity,
  PieChart,
} from 'lucide-react';

const CRYPTO_PRICES = [
  { symbol: 'BTC', name: 'Bitcoin', price: 67432.5 },
  { symbol: 'ETH', name: 'Ethereum', price: 3521.2 },
  { symbol: 'SOL', name: 'Solana', price: 172.45 },
  { symbol: 'XRP', name: 'Ripple', price: 0.5234 },
  { symbol: 'ADA', name: 'Cardano', price: 0.4521 },
  { symbol: 'DOT', name: 'Polkadot', price: 7.23 },
  { symbol: 'LINK', name: 'Chainlink', price: 14.56 },
  { symbol: 'AVAX', name: 'Avalanche', price: 35.78 },
];

export default function Portfolio() {
  const { user, profile } = useAuth();
  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      Promise.all([fetchHoldings(), fetchTrades()]).finally(() => setLoading(false));
    }
  }, [user]);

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

  const fetchTrades = async () => {
    const tradesRef = collection(db, 'trades');
    const q = query(
      tradesRef,
      where('userId', '==', user!.uid),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    const tradesData = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Trade[];
    setTrades(tradesData);
  };

  const getCryptoInfo = (symbol: string) => {
    return CRYPTO_PRICES.find((c) => c.symbol === symbol);
  };

  const holdingsValue = holdings.reduce((sum, h) => {
    const crypto = getCryptoInfo(h.symbol);
    return sum + (crypto?.price || 0) * h.quantity;
  }, 0);

  const totalValue = (profile?.balance || 0) + holdingsValue;

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 rounded-xl p-6 border border-slate-800">
          <div className="flex items-center gap-3 mb-4">
            <Wallet className="w-8 h-8 text-emerald-400" />
            <div>
              <p className="text-slate-400 text-sm">Cash Balance</p>
              <p className="text-2xl font-bold text-white">
                ${profile?.balance?.toLocaleString('en-US', { minimumFractionDigits: 2 }) || '0.00'}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 rounded-xl p-6 border border-slate-800">
          <div className="flex items-center gap-3 mb-4">
            <PieChart className="w-8 h-8 text-teal-400" />
            <div>
              <p className="text-slate-400 text-sm">Holdings Value</p>
              <p className="text-2xl font-bold text-white">
                ${holdingsValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 rounded-xl p-6 border border-slate-800">
          <div className="flex items-center gap-3 mb-4">
            <Activity className="w-8 h-8 text-cyan-400" />
            <div>
              <p className="text-slate-400 text-sm">Total Portfolio</p>
              <p className="text-2xl font-bold text-white">
                ${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Holdings */}
        <div className="bg-slate-900 rounded-xl border border-slate-800">
          <div className="p-4 border-b border-slate-800">
            <h2 className="text-lg font-semibold text-white">Your Holdings</h2>
          </div>
          <div className="divide-y divide-slate-800">
            {loading ? (
              <div className="p-8 text-center text-slate-400">Loading...</div>
            ) : holdings.length === 0 ? (
              <div className="p-8 text-center text-slate-400">
                No holdings yet. Start trading to build your portfolio.
              </div>
            ) : (
              holdings.map((holding) => {
                const crypto = getCryptoInfo(holding.symbol);
                const value = (crypto?.price || 0) * holding.quantity;
                return (
                  <div key={holding.id} className="flex items-center justify-between p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-slate-700 to-slate-600 flex items-center justify-center">
                        <span className="text-xs font-bold text-white">
                          {holding.symbol.slice(0, 2)}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-white">{holding.symbol}</p>
                        <p className="text-sm text-slate-400">
                          {holding.quantity.toFixed(6)} units
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium text-white">
                        ${value.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                      </p>
                      <p className="text-sm text-slate-400">
                        @ ${crypto?.price.toLocaleString() || 0}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Trade History */}
        <div className="bg-slate-900 rounded-xl border border-slate-800">
          <div className="p-4 border-b border-slate-800">
            <h2 className="text-lg font-semibold text-white">Trade History</h2>
          </div>
          <div className="divide-y divide-slate-800 max-h-[400px] overflow-y-auto">
            {loading ? (
              <div className="p-8 text-center text-slate-400">Loading...</div>
            ) : trades.length === 0 ? (
              <div className="p-8 text-center text-slate-400">No trades yet.</div>
            ) : (
              trades.map((trade) => (
                <div key={trade.id} className="flex items-center justify-between p-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`p-2 rounded-lg ${
                        trade.type === 'buy' ? 'bg-emerald-500/10' : 'bg-red-500/10'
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
                        {trade.quantity.toFixed(6)} @ ${trade.price.toLocaleString()}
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
                        ? trade.createdAt.toLocaleString()
                        : new Date(trade.createdAt as unknown as string).toLocaleString()}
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
