export type StockQuote = {
  symbol: string
  price: number
  change: number
  changePercent: string
  changePercentNum: number
  high?: number
  low?: number
  refreshed?: string
}

export const getQuoteKey = (ticker: string) => `quote:${ticker}`

const CACHE_KEY = "dsme_quote_cache"
const ONE_MIN = 60_000

function readCache(): Record<string, { at: number; data: StockQuote }> {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return {}
    return JSON.parse(raw)
  } catch {
    return {}
  }
}

function writeCache(map: Record<string, { at: number; data: StockQuote }>) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(map))
  } catch {
    // ignore write errors
  }
}

export function getCachedQuote(ticker: string): StockQuote | undefined {
  const cache = readCache()
  const hit = cache[ticker]
  if (!hit) return undefined
  // Return fresh if under 1 minute old, otherwise return stale (still useful for email preview)
  return hit.data
}

function getApiKey(): string {
  try {
    const k = localStorage.getItem("dsme_api_key")
    return k && k.trim() ? k.trim() : "demo"
  } catch {
    return "demo"
  }
}

/**
 * Fetch quote for a ticker. Uses localStorage cache to reduce API calls.
 * Uses an API key stored in localStorage via the Settings modal, or falls back to "demo".
 */
export async function getQuote(ticker: string): Promise<StockQuote | undefined> {
  const cache = readCache()
  const hit = cache[ticker]
  if (hit && Date.now() - hit.at < ONE_MIN) return hit.data

  const API_KEY = getApiKey()
  const url = new URL("https://www.alphavantage.co/query")
  url.searchParams.set("function", "GLOBAL_QUOTE")
  url.searchParams.set("symbol", ticker)
  url.searchParams.set("apikey", API_KEY)

  try {
    const res = await fetch(url.toString())
    const json = await res.json()
    const q = json?.["Global Quote"]
    if (!q) return hit?.data // return stale if available

    const parsed: StockQuote = {
      symbol: q["01. symbol"],
      price: toNum(q["05. price"]) ?? 0,
      change: toNum(q["09. change"]) ?? 0,
      changePercent: q["10. change percent"],
      changePercentNum: percentToNum(q["10. change percent"]),
      high: toNum(q["03. high"]),
      low: toNum(q["04. low"]),
      refreshed: q["07. latest trading day"],
    }

    cache[ticker] = { at: Date.now(), data: parsed }
    writeCache(cache)
    return parsed
  } catch {
    return hit?.data
  }
}

function toNum(v: any) {
  const n = Number(v)
  return Number.isFinite(n) ? n : undefined
}

function percentToNum(v: string | undefined) {
  if (!v) return 0
  const n = Number(String(v).replace("%", ""))
  return Number.isFinite(n) ? n : 0
}
