"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import useSWR from "swr"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import Navbar from "@/components/navbar"
import EmailModal from "@/components/email-modal"
import { sectors, TICKERS_BY_SECTOR, type Ticker, allTickers } from "@/lib/stocks"
import { getQuoteKey, getQuote, getCachedQuote, type StockQuote } from "@/lib/alpha-vantage"
import { cn } from "@/lib/utils"
import StockChart from "@/components/stock-chart"

type SelectedMap = Record<Ticker, boolean>

const DEDUPE_MS = 60_000

export default function DashboardPage() {
  const router = useRouter()
  const [userPresent, setUserPresent] = useState(false)
  const [selected, setSelected] = useState<SelectedMap>({} as SelectedMap)
  const [emailOpen, setEmailOpen] = useState(false)
  const [emailQuotes, setEmailQuotes] = useState<Record<string, StockQuote | undefined>>({})

  useEffect(() => {
    const u = localStorage.getItem("dsme_user")
    if (!u) {
      router.replace("/login")
      return
    }
    setUserPresent(true)

    const prefRaw = localStorage.getItem("dsme_selected")
    if (prefRaw) {
      try {
        setSelected(JSON.parse(prefRaw))
      } catch {
        initEmptySelection(setSelected)
      }
    } else {
      initEmptySelection(setSelected)
    }
  }, [router])

  useEffect(() => {
    if (Object.keys(selected).length) {
      localStorage.setItem("dsme_selected", JSON.stringify(selected))
    }
  }, [selected])

  const selectedTickers = useMemo(
    () =>
      Object.entries(selected)
        .filter(([, v]) => v)
        .map(([k]) => k) as Ticker[],
    [selected],
  )

  const allowedTickers: Set<Ticker> = useMemo(() => {
    if (selectedTickers.length > 0) return new Set(selectedTickers)
    const fallbacks: Ticker[] = []
    sectors.forEach((s) => {
      const first = TICKERS_BY_SECTOR[s][0]
      if (first) fallbacks.push(first)
    })
    return new Set(fallbacks)
  }, [selectedTickers])

  const handleToggle = (t: Ticker, next: boolean) => {
    setSelected((prev) => ({ ...prev, [t]: next }))
  }

  const onGenerateEmail = () => {
    const map: Record<string, StockQuote | undefined> = {}
    selectedTickers.forEach((t) => (map[t] = getCachedQuote(t)))
    setEmailQuotes(map)
    setEmailOpen(true)
  }

  if (!userPresent) {
    return (
      <main className="min-h-dvh grid place-items-center">
        <p className="text-muted-foreground">Checking session…</p>
      </main>
    )
  }

  return (
    <div className="min-h-dvh flex flex-col">
      <Navbar onLogout={() => router.replace("/login")} />
      <main className="container mx-auto px-4 py-6 grid gap-6">
        <header className="grid gap-2">
          <h1 className="text-2xl font-semibold text-pretty">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Select stocks to track. Data courtesy of Alpha Vantage. To reduce rate limits, open Settings in the navbar
            and add your own API key (stored locally).
          </p>
        </header>

        {sectors.map((sector) => (
          <section key={sector} className="grid gap-4">
            <h2 className="text-lg font-medium">{sector}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <AnimatePresence>
                {TICKERS_BY_SECTOR[sector].map((ticker) => (
                  <motion.div
                    key={ticker}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.2 }}
                  >
                    <StockCard
                      ticker={ticker}
                      selected={!!selected[ticker]}
                      onToggle={(v) => handleToggle(ticker, v)}
                      enabled={allowedTickers.has(ticker)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          </section>
        ))}

        <div className="flex items-center gap-3">
          <Button onClick={onGenerateEmail} disabled={selectedTickers.length === 0}>
            Generate Daily Summary Email
          </Button>
          <p className="text-sm text-muted-foreground">
            {selectedTickers.length === 0
              ? "Select at least one stock."
              : `${selectedTickers.length} stock(s) selected.`}
          </p>
        </div>
      </main>

      <EmailModal
        open={emailOpen}
        onOpenChange={setEmailOpen}
        selectedTickers={selectedTickers}
        quotesMap={emailQuotes}
      />
    </div>
  )
}

function initEmptySelection(setter: (v: SelectedMap) => void) {
  const init: SelectedMap = {} as SelectedMap
  allTickers.forEach((t) => (init[t] = false))
  setter(init)
}

function StockCard({
  ticker,
  selected,
  onToggle,
  enabled,
}: {
  ticker: Ticker
  selected: boolean
  onToggle: (v: boolean) => void
  enabled: boolean
}) {
  const key = enabled ? getQuoteKey(ticker) : null
  const { data, isLoading } = useSWR(
    key,
    async (k: string) => {
      const [, sym] = k.split(":")
      return getQuote(sym)
    },
    {
      revalidateOnFocus: false,
      dedupingInterval: DEDUPE_MS,
    },
  )

  const isUp = data && data.changePercentNum > 0
  const changeColor =
    data && data.changePercentNum !== 0 ? (isUp ? "text-green-600" : "text-red-600") : "text-muted-foreground"

  return (
    <Card className={cn("h-full", selected ? "ring-2 ring-blue-600" : "")}>
      <CardHeader className="flex-row items-start justify-between space-y-0">
        <CardTitle className="text-base">{ticker}</CardTitle>
        <div className="flex items-center gap-2">
          <input
            id={`sel-${ticker}`}
            type="checkbox"
            checked={selected}
            onChange={(e) => onToggle(e.target.checked)}
            className="h-4 w-4 accent-blue-600"
          />
          <label htmlFor={`sel-${ticker}`} className="text-xs cursor-pointer select-none">
            Track
          </label>
        </div>
      </CardHeader>
      <CardContent>
        {!enabled ? (
          <p className="text-sm text-muted-foreground">Not fetching (optimize API usage).</p>
        ) : isLoading ? (
          <div className="grid gap-2 text-sm">
            <p className="text-muted-foreground">Loading quote…</p>
          </div>
        ) : !data ? (
          <div className="grid gap-2 text-sm">
            <p className="text-muted-foreground">Data unavailable (rate limit?).</p>
          </div>
        ) : (
          <div className="grid gap-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Price</span>
              <span className="font-medium">${data.price.toFixed(2)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">% Change</span>
              <span className={changeColor}>{data.changePercent}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">High / Low</span>
              <span className="font-medium">
                ${data.high?.toFixed(2) ?? "—"} / ${data.low?.toFixed(2) ?? "—"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Trend</span>
              <div className="w-28 h-16">
                <StockChart symbol={ticker} isUp={!!isUp} />
              </div>
            </div>
            <p className="text-xs text-muted-foreground">Refreshed: {data.refreshed || "—"}</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
