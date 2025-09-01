"use client"

import { useMemo, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import type { Ticker } from "@/lib/stocks"
import type { StockQuote } from "@/lib/alpha-vantage"

export default function EmailModal({
  open,
  onOpenChange,
  selectedTickers,
  quotesMap,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  selectedTickers: Ticker[]
  quotesMap: Record<string, StockQuote | undefined>
}) {
  const [copied, setCopied] = useState(false)

  const emailText = useMemo(() => {
    const lines: string[] = []
    lines.push("Subject: Your Daily Stock Summary")
    lines.push("")
    lines.push("Hi there,")
    lines.push("")
    if (selectedTickers.length === 0) {
      lines.push("You haven't selected any stocks to track yet.")
    } else {
      lines.push("Here is your daily summary for your tracked stocks:")
      lines.push("")
      selectedTickers.forEach((t) => {
        const q = quotesMap[t]
        if (!q) {
          lines.push(`• ${t}: data unavailable`)
          return
        }
        const dir = q.changePercentNum > 0 ? "up" : q.changePercentNum < 0 ? "down" : "flat"
        lines.push(
          `• ${t}: $${q.price.toFixed(2)} (${q.changePercent}) today — ${dir}; High ${q.high?.toFixed(2) ?? "—"}, Low ${q.low?.toFixed(2) ?? "—"}`,
        )
      })
    }
    lines.push("")
    lines.push("Best,")
    lines.push("Daily Stock Alerts")
    return lines.join("\n")
  }, [selectedTickers, quotesMap])

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(emailText)
      setCopied(true)
      setTimeout(() => setCopied(false), 1200)
    } catch {
      // ignore
    }
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 grid place-items-center p-4"
          onClick={() => onOpenChange(false)}
          aria-modal
          role="dialog"
        >
          <div className="absolute inset-0 bg-black/40" />
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="relative z-10 w-full max-w-2xl rounded-md border bg-background p-4 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2">
              <h3 className="text-lg font-semibold">Generated Daily Email</h3>
              <p className="text-sm text-muted-foreground">Preview only; no email will be sent.</p>
            </div>
            <pre className="text-sm whitespace-pre-wrap rounded border bg-muted/30 p-3 max-h-[50dvh] overflow-auto">
              {emailText}
            </pre>
            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={handleCopy}
                className="h-9 rounded-md bg-primary px-3 text-sm text-primary-foreground hover:opacity-90"
              >
                {copied ? "Copied!" : "Copy to clipboard"}
              </button>
              <button
                onClick={() => onOpenChange(false)}
                className="h-9 rounded-md border px-3 text-sm hover:bg-accent"
              >
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
