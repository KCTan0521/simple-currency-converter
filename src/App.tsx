import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ArrowLeftRight, 
  TrendingUp, 
  Info, 
  Coins, 
  RefreshCw, 
  AlertCircle,
  TrendingDown,
  Check
} from 'lucide-react';

// Popular world currencies with flag emojis and symbols
const CURRENCIES = [
  { code: 'USD', name: 'US Dollar', flag: '🇺🇸', symbol: '$' },
  { code: 'EUR', name: 'Euro', flag: '🇪🇺', symbol: '€' },
  { code: 'GBP', name: 'British Pound', flag: '🇬🇧', symbol: '£' },
  { code: 'JPY', name: 'Japanese Yen', flag: '🇯🇵', symbol: '¥' },
  { code: 'AUD', name: 'Australian Dollar', flag: '🇦🇺', symbol: 'A$' },
  { code: 'CAD', name: 'Canadian Dollar', flag: '🇨🇦', symbol: 'C$' },
  { code: 'CHF', name: 'Swiss Franc', flag: '🇨🇭', symbol: 'CHF' },
  { code: 'CNY', name: 'Chinese Yuan', flag: '🇨🇳', symbol: '¥' },
  { code: 'INR', name: 'Indian Rupee', flag: '🇮🇳', symbol: '₹' },
  { code: 'SGD', name: 'Singapore Dollar', flag: '🇸🇬', symbol: 'S$' },
  { code: 'MYR', name: 'Malaysia Ringgit', flag: '🇲🇾', symbol: 'RM' },
  { code: 'NZD', name: 'New Zealand Dollar', flag: '🇳🇿', symbol: 'NZ$' },
  { code: 'HKD', name: 'Hong Kong Dollar', flag: '🇭🇰', symbol: 'HK$' },
  { code: 'KRW', name: 'South Korean Won', flag: '🇰🇷', symbol: '₩' },
  { code: 'MXN', name: 'Mexican Peso', flag: '🇲🇽', symbol: 'Mex$' },
  { code: 'BRL', name: 'Brazilian Real', flag: '🇧🇷', symbol: 'R$' },
  { code: 'ZAR', name: 'South African Rand', flag: '🇿🇦', symbol: 'R' },
  { code: 'AED', name: 'UAE Dirham', flag: '🇦🇪', symbol: 'د.إ' },
  { code: 'THB', name: 'Thai Baht', flag: '🇹🇭', symbol: '฿' },
];

export default function App() {
  // Input states
  const [amount, setAmount] = useState<string>('100');
  const [fromCurrency, setFromCurrency] = useState<string>('USD');
  const [toCurrency, setToCurrency] = useState<string>('EUR');

  // Display result states (what is currently displayed as converted)
  const [displayAmount, setDisplayAmount] = useState<number>(100);
  const [displayFrom, setDisplayFrom] = useState<string>('USD');
  const [displayTo, setToDisplayTo] = useState<string>('EUR');
  const [convertedResult, setConvertedResult] = useState<number | null>(null);
  const [exchangeRate, setExchangeRate] = useState<number | null>(null);

  // API query cache and states
  const [rates, setRates] = useState<Record<string, number> | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdatedTime, setLastUpdatedTime] = useState<string | null>(null);
  const [successAnimation, setSuccessAnimation] = useState<boolean>(false);

  // Fetch exchange rates from free, keyless public API with specified base currency
  const fetchRates = async (base: string, targetAmountStr?: string, forceConvert: boolean = false) => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`https://open.er-api.com/v6/latest/${base}`);
      if (!response.ok) {
        throw new Error(`Failed to fetch live exchange rates (HTTP ${response.status}).`);
      }
      const data = await response.json();
      if (data && data.rates) {
        setRates(data.rates);
        setError(null);
        
        // Update last updated time if present in response
        if (data.time_last_update_utc) {
          const date = new Date(data.time_last_update_utc);
          setLastUpdatedTime(date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ' + date.toLocaleDateString());
        }

        // Auto convert if requested or if we are forcing it (e.g. on mount/swap)
        const amtStr = targetAmountStr !== undefined ? targetAmountStr : amount;
        const currentAmount = parseFloat(amtStr);
        const rate = data.rates[toCurrency];
        
        if (rate !== undefined && !isNaN(currentAmount)) {
          setConvertedResult(currentAmount * rate);
          setExchangeRate(rate);
          setDisplayAmount(currentAmount);
          setDisplayFrom(base);
          setToDisplayTo(toCurrency);
          
          if (forceConvert) {
            triggerSuccessAnimation();
          }
        }
      } else {
        throw new Error("Invalid exchange rate payload structure from API.");
      }
    } catch (err: any) {
      console.error('Fetch rates error:', err);
      setError(err.message || 'An error occurred while connecting to the exchange rate service.');
      setConvertedResult(null);
      setExchangeRate(null);
    } finally {
      setLoading(false);
    }
  };

  // Initial fetch on mount
  useEffect(() => {
    fetchRates('USD', '100', false);
  }, []);

  // Fetch new rates automatically if the From currency selection changes, ensuring we have correct rates
  useEffect(() => {
    // Only auto-fetch if we are changing base currency and it differs from current rate base
    if (rates && fromCurrency !== displayFrom) {
      fetchRates(fromCurrency, amount, false);
    }
  }, [fromCurrency]);

  // When To currency changes, update the conversion result with the current cached rates immediately
  useEffect(() => {
    if (rates && rates[toCurrency] !== undefined) {
      const currentAmount = parseFloat(amount);
      if (!isNaN(currentAmount)) {
        const rate = rates[toCurrency];
        setConvertedResult(currentAmount * rate);
        setExchangeRate(rate);
        setDisplayAmount(currentAmount);
        setDisplayFrom(fromCurrency);
        setToDisplayTo(toCurrency);
      }
    }
  }, [toCurrency]);

  const triggerSuccessAnimation = () => {
    setSuccessAnimation(true);
    const timer = setTimeout(() => setSuccessAnimation(false), 1500);
    return () => clearTimeout(timer);
  };

  // Perform full conversion
  const handleConvert = (e: React.FormEvent) => {
    e.preventDefault();
    const currentAmount = parseFloat(amount);
    
    if (isNaN(currentAmount) || currentAmount <= 0) {
      setError("Please enter a valid amount greater than zero.");
      return;
    }

    // Always fetch freshest live rates on explicit Convert click
    fetchRates(fromCurrency, amount, true);
  };

  // Swap From and To currencies instantly
  const handleSwap = () => {
    const originalFrom = fromCurrency;
    const originalTo = toCurrency;
    
    // Switch the dropdown values
    setFromCurrency(originalTo);
    setToCurrency(originalFrom);

    // Immediately fetch new rates for originalTo as the new base, converting original amount
    fetchRates(originalTo, amount, true);
  };

  const currentFromSymbol = CURRENCIES.find(c => c.code === fromCurrency)?.symbol || '$';
  const currentToSymbol = CURRENCIES.find(c => c.code === toCurrency)?.symbol || '€';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1C1B1F] flex flex-col font-sans selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* Dynamic Progress Indicator for Material Loading */}
      {loading && (
        <div className="fixed top-0 left-0 right-0 h-1.5 bg-indigo-100 z-50 overflow-hidden">
          <div className="h-full bg-indigo-600 animate-infinite-scroll rounded-full"></div>
        </div>
      )}

      {/* Header */}
      <header className="w-full max-w-5xl mx-auto px-6 py-6 flex items-center justify-between border-b border-slate-100">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 text-white p-2.5 rounded-2xl shadow-lg shadow-indigo-100 flex items-center justify-center">
            <Coins className="w-6 h-6" id="logo-icon" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900" id="app-title">
              Simple Currency Converter
            </h1>
            <p className="text-xs text-slate-500 font-medium">Google Material Design 3 theme</p>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-md w-full mx-auto px-4 py-8 flex flex-col gap-6 justify-center">
        
        {/* SECTION 1: Converter */}
        <section 
          id="section-converter" 
          className="bg-white rounded-3xl p-6 md:p-8 shadow-xl shadow-slate-100 border border-slate-100/80 flex flex-col gap-6"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
              <span className="w-1.5 h-6 bg-indigo-600 rounded-full inline-block"></span>
              Exchange Converter
            </h2>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Rates Live
            </div>
          </div>

          <form onSubmit={handleConvert} className="flex flex-col gap-5">
            {/* Amount Input */}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="amount-input" className="text-xs font-bold text-slate-500 px-1 uppercase tracking-wider">
                Amount to convert
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg font-bold text-slate-400">
                  {currentFromSymbol}
                </span>
                <input
                  id="amount-input"
                  type="number"
                  min="0.01"
                  step="any"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-slate-900 placeholder-slate-400 font-semibold text-lg pl-10 pr-4 py-4 rounded-2xl transition-all duration-200 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 border border-transparent"
                  placeholder="Enter amount..."
                  required
                />
              </div>
            </div>

            {/* Currency Selectors & Swap */}
            <div className="flex flex-col gap-4 relative">
              
              {/* From Currency Selector */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="from-currency" className="text-xs font-bold text-slate-500 px-1 uppercase tracking-wider">
                  From Currency
                </label>
                <div className="relative">
                  <select
                    id="from-currency"
                    value={fromCurrency}
                    onChange={(e) => setFromCurrency(e.target.value)}
                    className="w-full appearance-none bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-slate-800 font-semibold py-4 pl-11 pr-10 rounded-2xl cursor-pointer transition-all duration-200 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 border border-transparent"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} &nbsp; {c.code} &mdash; {c.name}
                      </option>
                    ))}
                  </select>
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-xl">
                    {CURRENCIES.find(c => c.code === fromCurrency)?.flag}
                  </span>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none border-l-4 border-r-4 border-t-4 border-transparent border-t-slate-500 w-0 h-0"></div>
                </div>
              </div>

              {/* Decorative Circular Swap Button */}
              <div className="flex justify-center -my-2 z-10">
                <button
                  id="btn-swap"
                  type="button"
                  onClick={handleSwap}
                  aria-label="Swap currencies"
                  className="bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 text-white p-3.5 rounded-full transition-all duration-200 shadow-md shadow-indigo-200 hover:scale-105 active:scale-95 flex items-center justify-center cursor-pointer border border-white"
                >
                  <ArrowLeftRight className="w-5 h-5 rotate-90 md:rotate-0" />
                </button>
              </div>

              {/* To Currency Selector */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="to-currency" className="text-xs font-bold text-slate-500 px-1 uppercase tracking-wider">
                  To Currency
                </label>
                <div className="relative">
                  <select
                    id="to-currency"
                    value={toCurrency}
                    onChange={(e) => setToCurrency(e.target.value)}
                    className="w-full appearance-none bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-slate-800 font-semibold py-4 pl-11 pr-10 rounded-2xl cursor-pointer transition-all duration-200 outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 border border-transparent"
                  >
                    {CURRENCIES.map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.flag} &nbsp; {c.code} &mdash; {c.name}
                      </option>
                    ))}
                  </select>
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none text-xl">
                    {CURRENCIES.find(c => c.code === toCurrency)?.flag}
                  </span>
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none border-l-4 border-r-4 border-t-4 border-transparent border-t-slate-500 w-0 h-0"></div>
                </div>
              </div>

            </div>

            {/* Convert Action Button */}
            <button
              id="btn-convert"
              type="submit"
              disabled={loading}
              className={`mt-2 font-semibold py-4 px-6 rounded-2xl transition-all duration-200 flex items-center justify-center gap-2.5 cursor-pointer text-center text-white ${
                loading 
                  ? 'bg-slate-400 cursor-not-allowed shadow-none' 
                  : 'bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 shadow-lg shadow-indigo-100 hover:scale-[1.01] active:scale-[0.99]'
              }`}
            >
              <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Fetching Rates...' : 'Convert Currency'}
            </button>
          </form>
        </section>

        {/* ERROR SCREEN */}
        {error && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-rose-50 border border-rose-200 rounded-3xl p-5 flex gap-3 items-start text-rose-800"
            id="error-message-box"
          >
            <AlertCircle className="w-5 h-5 shrink-0 text-rose-500 mt-0.5" />
            <div className="flex flex-col gap-1.5">
              <h4 className="font-bold text-sm">Failed to Load Rates</h4>
              <p className="text-xs leading-relaxed opacity-90">
                {error}
              </p>
              <button 
                onClick={() => fetchRates(fromCurrency, amount, true)}
                className="self-start text-xs font-bold underline hover:text-rose-900 cursor-pointer mt-1"
              >
                Try Again
              </button>
            </div>
          </motion.div>
        )}

        {/* SECTION 2: Result */}
        <section 
          id="section-result"
          className="bg-white rounded-3xl p-6 md:p-8 shadow-xl shadow-slate-100 border border-slate-100/80 flex flex-col gap-4 relative overflow-hidden"
        >
          {/* Animated check on success convert */}
          <AnimatePresence>
            {successAnimation && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.8 }}
                className="absolute top-4 right-4 bg-emerald-100 text-emerald-800 p-1.5 rounded-full"
              >
                <Check className="w-4 h-4" />
              </motion.div>
            )}
          </AnimatePresence>

          <h2 className="text-xs font-bold text-slate-500 tracking-wider uppercase flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-500" />
            Conversion Result
          </h2>
          
          <div className="flex flex-col gap-2">
            {convertedResult !== null ? (
              <div className="flex flex-col">
                {/* Source Amount */}
                <span className="text-sm font-semibold text-slate-500 font-mono">
                  {Number(displayAmount).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 6 })} {displayFrom} =
                </span>
                
                {/* Converted Output */}
                <span className="text-3xl font-extrabold text-[#1C1B1F] tracking-tight leading-tight mt-1" id="result-display-large">
                  {currentToSymbol}{' '}
                  {convertedResult.toLocaleString(undefined, { 
                    minimumFractionDigits: 2, 
                    maximumFractionDigits: 4 
                  })}{' '}
                  <span className="text-xl text-indigo-600 font-bold">{displayTo}</span>
                </span>

                {/* Exchange Rate details */}
                <div 
                  className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-slate-500"
                  id="result-exchange-rate"
                >
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-slate-700">Exchange Rate:</span>
                    <span className="font-mono bg-indigo-50/50 text-indigo-700 border border-indigo-100 px-2 py-0.5 rounded-md font-bold">
                      1 {displayFrom} = {exchangeRate?.toFixed(6)} {displayTo}
                    </span>
                  </div>
                  {lastUpdatedTime && (
                    <span className="text-[10px] text-slate-400 italic">
                      Updated: {lastUpdatedTime}
                    </span>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-4 text-center text-sm text-slate-400 font-medium">
                {loading ? 'Fetching current rates...' : 'Enter an amount and click Convert'}
              </div>
            )}
          </div>
        </section>

        {/* SECTION 3: About */}
        <section 
          id="section-about"
          className="bg-[#EEF1FA]/60 border border-[#E1E5F2] rounded-3xl p-5 flex gap-4 items-start"
        >
          <div className="bg-white text-indigo-600 p-2 rounded-xl border border-[#D5D9E7] shadow-sm flex items-center justify-center shrink-0">
            <Info className="w-5 h-5" />
          </div>
          <div className="flex flex-col gap-1.5">
            <h3 className="text-sm font-bold text-slate-900">
              About Exchange Rates
            </h3>
            <p className="text-xs leading-relaxed text-slate-600">
              Exchange rates are live and may change over time. Rates are fetched in real-time from official currency registries. Real-time rates can fluctuate slightly based on global market dynamics.
            </p>
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="py-8 text-center text-[11px] text-slate-400 font-medium tracking-wide">
        Simple Currency Converter &bull; Styled with Material You Design 3 &bull; 2026
      </footer>
    </div>
  );
}
