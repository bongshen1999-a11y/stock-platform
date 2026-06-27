import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { db, updateUserBalance } from '../lib/firebase';
import {
  collection,
  query,
  where,
  getDocs,
  addDoc,
  setDoc,
  doc,
  serverTimestamp,
} from 'firebase/firestore';
import {
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  AlertCircle,
  Loader2,
  CheckCircle,
} from 'lucide-react';

const CRYPTO_PRICES = [
  { symbol: 'BTC', name: 'Bitcoin', price: 67432.5, change24h: 2.34 },
  { symbol: 'ETH', name: 'Ethereum', price: 3521.2, change24h: 1.56 },
  { symbol: 'SOL', name: 'Solana', price: 172.45, change24h: -0.82 },
  { symbol: 'XRP', name: 'Ripple', price: 0.5234, change24h: 3.21 },
  { symbol: 'ADA', name: 'Cardano', price: 0.4521, change24h: -1.45 },
  { symbol: 'DOT', name: 'Polkadot', price: 7.23, change24h: 0.98 },
  { symbol: 'LINK', name: 'Chainlink', price: 14.56, change24h: 2.11 },
  { symbol: 'AVAX', name: 'Avalanche', price: 35.78, change24h: -0.34 },
];

interface TradingProps {
  selectedAsset?: string;
}

export default function Trading({ selectedAsset }: TradingProps) {
  const { user, profile, refreshProfile } = useAuth();
  const [selectedCrypto, setSelectedCrypto] = useState(
    CRYPTO_PRICES.find((c) => c.symbol === selectedAsset) || CRYPTO_PRICES[0]
  );
  const [tradeType, setTradeType] = useState<'buy' | 'sell'>('buy');
  const [quantity, setQuantity] = useState('');
  const [holdingQuantity, setHoldingQuantity] = useState(0);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<null | { type: 'success' | 'error'; message: string }>(
    null
  );

  useEffect(() => {
    if (selectedAsset && selectedAsset !== selectedCrypto.symbol) {
      const crypto = CRYPTO_PRICES.find((c) => c.symbol === selectedAsset);
      if (crypto) setSelectedCrypto(crypto);
    }
  }, [selectedAsset]);

  useEffect(() => {
    if (user) fetchHolding();
  }, [user, selectedCrypto]);

  const fetchHolding = async () => {
    const holdingsRef = collection(db, 'holdings');
    const q = query(
      holdingsRef,
      where('userId', '==', user!.uid),
      where('symbol', '==', selectedCrypto.symbol)
    );
    const snapshot = await getDocs(q);
    if (!snapshot.empty) {
      const data = snapshot.docs[0].data();
      setHoldingQuantity(data.quantity || 0);
    } else {
      setHoldingQuantity(0);
    }
  };

  const total = parseFloat(quantity) * selectedCrypto.price || 0;
  const maxBuy = profile ? profile.balance / selectedCrypto.price : 0;
  const maxSell = holdingQuantity;

  const handleQuickAmount = (percentage: number) => {
    const maxAmount = tradeType === 'buy' ? maxBuy : maxSell;
    setQuantity((maxAmount * percentage).toFixed(6));
  };

  const handleTrade = async () => {
    if (!user || !profile) return;

    const qty = parseFloat(quantity);
    if (isNaN(qty) || qty <= 0) {
      setStatus({ type: 'error', message: 'Enter a valid quantity' });
      return;
    }

    const currentPrice = selectedCrypto.price;
    const tradeTotal = qty * currentPrice;

    if (tradeType === 'buy') {
      if (tradeTotal > profile.balance) {
        setStatus({ type: 'error', message: 'Insufficient balance' });
        return;
      }
    } else {
      if (qty > holdingQuantity) {
        setStatus({ type: 'error', message: 'Insufficient holdings' });
        return;
      }
    }

    setLoading(true);
    setStatus(null);

    try {
      // Save trade
      await addDoc(collection(db, 'trades'), {
        userId: user.uid,
        symbol: selectedCrypto.symbol,
        type: tradeType,
        quantity: qty,
        price: currentPrice,
        total: tradeTotal,
        createdAt: serverTimestamp(),
      });

      // Update profile balance
      const newBalance =
        tradeType === 'buy'
          ? profile.balance - tradeTotal
          : profile.balance + tradeTotal;
      await updateUserBalance(user.uid, newBalance);

      // Update or create holding
      const holdingsRef = collection(db, 'holdings');
      const q = query(
        holdingsRef,
        where('userId', '==', user.uid),
        where('symbol', '==', selectedCrypto.symbol)
      );
      const snapshot = await getDocs(q);

      if (tradeType === 'buy') {
        const newQty = holdingQuantity + qty;
        if (snapshot.empty) {
          await addDoc(holdingsRef, {
            userId: user.uid,
            symbol: selectedCrypto.symbol,
            quantity: qty,
          });
        } else {
          const holdingDoc = snapshot.docs[0];
          await setDoc(
            doc(db, 'holdings', holdingDoc.id),
            { quantity: newQty },
            { merge: true }
          );
        }
      } else {
        const newQty = holdingQuantity - qty;
        if (!snapshot.empty) {
          const holdingDoc = snapshot.docs[0];
          await setDoc(
            doc(db, 'holdings', holdingDoc.id),
            { quantity: newQty },
            { merge: true }
          );
        }
      }

      await refreshProfile();
      await fetchHolding();
      setStatus({
        type: 'success',
        message: `Successfully ${tradeType === 'buy' ? 'bought' : 'sold'} ${qty.toFixed(6)} ${selectedCrypto.symbol}`,
      });
      setQuantity('');
    } catch {
      setStatus({ type: 'error', message: 'Trade failed. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Asset Selector */}
      <div className="lg:col-span-1">
        <div className="bg-slate-900 rounded-xl border border-slate-800">
          <div className="p-4 border-b border-slate-800">
            <h2 className="text-lg font-semibold text-white">Select Asset</h2>
          </div>
          <div className="divide-y divide-slate-800 max-h-[500px] overflow-y-auto">
            {CRYPTO_PRICES.map((crypto) => (
              <button
                key={crypto.symbol}
                onClick={() => {
                  setSelectedCrypto(crypto);
                  setQuantity('');
                  setStatus(null);
                }}
                className={`w-full flex items-center justify-between p-4 transition-colors ${
                  selectedCrypto.symbol === crypto.symbol
                    ? 'bg-emerald-500/10 border-l-2 border-emerald-500'
                    : 'hover:bg-slate-800/50'
                }`}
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
                  <p className="font-medium text-white text-sm">
                    ${crypto.price.toLocaleString()}
                  </p>
                  <p
                    className={`text-xs ${
                      crypto.change24h >= 0 ? 'text-emerald-400' : 'text-red-400'
                    }`}
                  >
                    {crypto.change24h >= 0 ? '+' : ''}
                    {crypto.change24h.toFixed(2)}%
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Trading Panel */}
      <div className="lg:col-span-2 space-y-6">
        {/* Selected Asset Info */}
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-slate-700 to-slate-600 flex items-center justify-center">
                <span className="text-lg font-bold text-white">
                  {selectedCrypto.symbol}
                </span>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-white">{selectedCrypto.name}</h2>
                <p className="text-slate-400">{selectedCrypto.symbol}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-white">
                ${selectedCrypto.price.toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </p>
              <div
                className={`flex items-center justify-end gap-1 ${
                  selectedCrypto.change24h >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {selectedCrypto.change24h >= 0 ? (
                  <TrendingUp className="w-4 h-4" />
                ) : (
                  <TrendingDown className="w-4 h-4" />
                )}
                <span className="font-medium">
                  {selectedCrypto.change24h >= 0 ? '+' : ''}
                  {selectedCrypto.change24h.toFixed(2)}%
                </span>
              </div>
            </div>
          </div>

          {/* Holdings Info */}
          <div className="grid grid-cols-2 gap-4">
            <div className="bg-slate-800 rounded-lg p-4">
              <p className="text-slate-400 text-sm">Your Holdings</p>
              <p className="text-xl font-bold text-white">
                {holdingQuantity.toFixed(6)} {selectedCrypto.symbol}
              </p>
              <p className="text-slate-400 text-sm">
                = ${(holdingQuantity * selectedCrypto.price).toLocaleString('en-US', { minimumFractionDigits: 2 })}
              </p>
            </div>
            <div className="bg-slate-800 rounded-lg p-4">
              <p className="text-slate-400 text-sm">Available Balance</p>
              <p className="text-xl font-bold text-white">
                ${profile?.balance?.toLocaleString('en-US', { minimumFractionDigits: 2 }) || '0.00'}
              </p>
              <p className="text-slate-400 text-sm">
                = {maxBuy.toFixed(6)} {selectedCrypto.symbol}
              </p>
            </div>
          </div>
        </div>

        {/* Trade Form */}
        <div className="bg-slate-900 rounded-xl border border-slate-800 p-6">
          {/* Toggle */}
          <div className="flex bg-slate-800 rounded-lg p-1 mb-6">
            <button
              onClick={() => {
                setTradeType('buy');
                setQuantity('');
                setStatus(null);
              }}
              className={`flex-1 py-3 rounded-md font-medium transition-all ${
                tradeType === 'buy'
                  ? 'bg-emerald-500 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ArrowUpRight className="inline w-4 h-4 mr-2" />
              Buy
            </button>
            <button
              onClick={() => {
                setTradeType('sell');
                setQuantity('');
                setStatus(null);
              }}
              className={`flex-1 py-3 rounded-md font-medium transition-all ${
                tradeType === 'sell'
                  ? 'bg-red-500 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ArrowDownRight className="inline w-4 h-4 mr-2" />
              Sell
            </button>
          </div>

          {/* Status Message */}
          {status && (
            <div
              className={`flex items-center gap-2 p-3 rounded-lg mb-4 ${
                status.type === 'success'
                  ? 'bg-emerald-500/10 text-emerald-400'
                  : 'bg-red-500/10 text-red-400'
              }`}
            >
              {status.type === 'success' ? (
                <CheckCircle className="w-4 h-4" />
              ) : (
                <AlertCircle className="w-4 h-4" />
              )}
              <span className="text-sm">{status.message}</span>
            </div>
          )}

          {/* Quantity Input */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Quantity ({selectedCrypto.symbol})
            </label>
            <input
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              placeholder="0.000000"
              step="0.000001"
              min="0"
              className="w-full bg-slate-800 border border-slate-700 rounded-lg px-4 py-3 text-white text-lg placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
            />
          </div>

          {/* Quick Amount Buttons */}
          <div className="flex gap-2 mb-6">
            {[0.25, 0.5, 0.75, 1].map((pct) => (
              <button
                key={pct}
                onClick={() => handleQuickAmount(pct)}
                className="flex-1 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-sm rounded-lg transition-colors"
              >
                {pct * 100}%
              </button>
            ))}
          </div>

          {/* Order Summary */}
          <div className="bg-slate-800 rounded-lg p-4 mb-6">
            <div className="flex justify-between mb-2">
              <span className="text-slate-400">Price</span>
              <span className="text-white">
                ${selectedCrypto.price.toLocaleString()}
              </span>
            </div>
            <div className="flex justify-between mb-2">
              <span className="text-slate-400">Quantity</span>
              <span className="text-white">
                {parseFloat(quantity)?.toFixed(6) || '0.000000'} {selectedCrypto.symbol}
              </span>
            </div>
            <div className="border-t border-slate-700 pt-2 mt-2">
              <div className="flex justify-between">
                <span className="text-slate-400 font-medium">Total</span>
                <span className="text-white font-bold">
                  ${total.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            onClick={handleTrade}
            disabled={loading || !quantity || parseFloat(quantity) <= 0}
            className={`w-full py-4 rounded-lg font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 ${
              tradeType === 'buy'
                ? 'bg-emerald-500 hover:bg-emerald-600 text-white'
                : 'bg-red-500 hover:bg-red-600 text-white'
            }`}
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                {tradeType === 'buy' ? (
                  <ArrowUpRight className="w-5 h-5" />
                ) : (
                  <ArrowDownRight className="w-5 h-5" />
                )}
                {tradeType === 'buy' ? 'Buy' : 'Sell'} {selectedCrypto.symbol}
              </>
            )}
          </button>

          {/* Constraints */}
          <div className="mt-4 text-center text-sm text-slate-500">
            {tradeType === 'buy' ? (
              <p>Max: {maxBuy.toFixed(6)} {selectedCrypto.symbol} (${profile?.balance?.toLocaleString()} available)</p>
            ) : (
              <p>Max: {maxSell.toFixed(6)} {selectedCrypto.symbol} available</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
