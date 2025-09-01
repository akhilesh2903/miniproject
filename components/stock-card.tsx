"use client"

import { motion } from "framer-motion"
import StockChart from "./stock-chart"

type Quote = {
  symbol: string
  price: number | null
  change: number | null
  changePercent: number | null
  high: number | null
  low: number | null
  volume: number | null
}

export default function StockCard({
  symbol,
  quote,
  loading,
  selected,
  onToggle,
}: {
  symbol: string
  quote?: Quote
  loading?: boolean
  selected?: boolean
  onToggle?: () => void
}) {
  const isUp = (quote?.changePercent ?? 0) >= 0

  return (
    <motion.article
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className="rounded-xl bg-card border border-border shadow-sm p-4 flex flex-col gap-3"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={!!selected}
            onChange={onToggle}
            aria-label={`Track ${symbol}`}
            className="h-4 w-4 accent-blue-600"
          />
          <h3 className="font-semibold">{symbol}</h3>
        </div>
        <span
          className={`text-xs px-2 py-0.5 rounded-full ${
            isUp
              ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400"
              : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400"
          }`}
        >
          {quote?.changePercent != null ? `${quote.changePercent.toFixed(2)}%` : loading ? "…" : "—"}
        </span>
      </div>

      <div className="flex items-center justify-between">
        <div>
          <div className="text-2xl font-semibold">
            {quote?.price != null ? `$${quote.price.toFixed(2)}` : loading ? "…" : "—"}
          </div>
          <div className="text-xs text-muted-foreground">
            {quote?.high != null && quote?.low != null
              ? `H: $${quote.high.toFixed(2)} • L: $${quote.low.toFixed(2)}`
              : loading
                ? "Loading…"
                : "No data"}
          </div>
        </div>
        <div className="w-28 h-16">
          <StockChart symbol={symbol} isUp={isUp} />
        </div>
      </div>

      <div className="text-xs text-muted-foreground">
        Vol: {quote?.volume != null ? Intl.NumberFormat().format(quote.volume) : loading ? "…" : "—"}
      </div>
    </motion.article>
  )
}
