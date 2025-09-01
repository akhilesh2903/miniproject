"use client"

import { useState } from "react"
import { useQuotes } from "@/hooks/use-quotes"

type Provider = "alphavantage" | "finnhub" | "twelvedata"

const DEFAULT_TICKERS = ["AAPL", "MSFT", "GOOGL"]

export function QuotesDemo() {
  const [symbols, setSymbols] = useState<string[]>(DEFAULT_TICKERS)
  const [provider, setProvider] = useState<Provider>("alphavantage")
  const [input, setInput] = useState(DEFAULT_TICKERS.join(","))

  const { quotes, isLoading, isError, provider: usedProvider, refresh } = useQuotes(symbols, provider)

  const apply = () => {
    const arr = input
      .split(",")
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)
    setSymbols(arr)
  }

  return (
    <div className="max-w-xl mx-auto p-4 space-y-4">
      <h1 className="text-2xl font-semibold text-balance">Quotes Demo</h1>

      <div className="flex flex-col gap-2">
        <label className="text-sm font-medium">Symbols (comma-separated)</label>
        <div className="flex gap-2">
          <input
            className="flex-1 rounded-md border px-3 py-2 text-sm"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g., AAPL,MSFT,GOOGL"
          />
          <button onClick={apply} className="rounded-md bg-blue-600 px-3 py-2 text-white text-sm hover:bg-blue-700">
            Apply
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <label className="text-sm font-medium">Provider:</label>
        <select
          className="rounded-md border px-3 py-2 text-sm"
          value={provider}
          onChange={(e) => setProvider(e.target.value as Provider)}
        >
          <option value="alphavantage">Alpha Vantage</option>
          <option value="finnhub">Finnhub</option>
          <option value="twelvedata">Twelve Data</option>
        </select>
        <button onClick={() => refresh()} className="rounded-md border px-3 py-2 text-sm hover:bg-gray-50">
          Refresh
        </button>
      </div>

      <div className="text-sm text-gray-500">
        Using provider: <span className="font-medium">{usedProvider}</span>
      </div>

      {isLoading && <div className="text-sm">Loading quotes…</div>}
      {isError && <div className="text-sm text-red-600">Failed to load quotes</div>}

      <div className="grid grid-cols-1 gap-3">
        {quotes.map((q) => (
          <div key={q.symbol} className="rounded-lg border p-3">
            <div className="flex items-center justify-between">
              <div className="font-medium">{q.symbol}</div>
              <div className="text-xs text-gray-500">
                {q.timestamp ? new Date(q.timestamp).toLocaleTimeString() : ""}
              </div>
            </div>
            {q.error ? (
              <div className="text-sm text-red-600">Error: {q.error}</div>
            ) : (
              <div className="mt-1 grid grid-cols-3 gap-2 text-sm">
                <div>
                  <div className="text-gray-500">Price</div>
                  <div className="font-semibold">{q.price ?? "-"}</div>
                </div>
                <div>
                  <div className="text-gray-500">% Change</div>
                  <div
                    className={
                      q.changePercent != null
                        ? q.changePercent >= 0
                          ? "font-semibold text-green-600"
                          : "font-semibold text-red-600"
                        : "font-semibold"
                    }
                  >
                    {q.changePercent != null ? `${q.changePercent.toFixed(2)}%` : "-"}
                  </div>
                </div>
                <div className="flex gap-3">
                  <div>
                    <div className="text-gray-500">High</div>
                    <div className="font-semibold">{q.high ?? "-"}</div>
                  </div>
                  <div>
                    <div className="text-gray-500">Low</div>
                    <div className="font-semibold">{q.low ?? "-"}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        ))}
        {quotes.length === 0 && !isLoading && <div className="text-sm text-gray-500">No symbols selected.</div>}
      </div>
    </div>
  )
}
