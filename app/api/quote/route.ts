import { NextResponse } from "next/server"

type Provider = "alphavantage" | "finnhub" | "twelvedata"

type NormalizedQuote = {
  symbol: string
  price: number | null
  changePercent: number | null // 1.23 means +1.23%
  high: number | null
  low: number | null
  source: Provider
  timestamp: number
  error?: string
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url)
    const symbolsParam = searchParams.get("symbol") || searchParams.get("symbols")
    const provider = (searchParams.get("provider") as Provider) || "alphavantage"

    if (!symbolsParam) {
      return NextResponse.json(
        { error: "Missing required query param: symbol (e.g., /api/quote?symbol=AAPL,MSFT)" },
        { status: 400 },
      )
    }

    const symbols = symbolsParam
      .split(",")
      .map((s) => s.trim().toUpperCase())
      .filter(Boolean)

    if (symbols.length === 0) {
      return NextResponse.json({ error: "No valid symbols provided." }, { status: 400 })
    }

    let results: NormalizedQuote[] = []
    if (provider === "finnhub") {
      results = await fetchFinnhubQuotes(symbols)
    } else if (provider === "twelvedata") {
      results = await fetchTwelveDataQuotes(symbols)
    } else {
      results = await fetchAlphaVantageQuotes(symbols)
    }

    return NextResponse.json({ provider, results, count: results.length })
  } catch (err: any) {
    return NextResponse.json({ error: "Unexpected error", details: err?.message ?? String(err) }, { status: 500 })
  }
}

// ---------------- Provider Implementations ----------------

async function fetchFinnhubQuotes(symbols: string[]) {
  const token = process.env.FINNHUB_API_KEY
  if (!token) {
    return symbols.map((symbol) => empty(symbol, "finnhub", "Missing FINNHUB_API_KEY"))
  }
  const base = "https://finnhub.io/api/v1/quote"
  return Promise.all(
    symbols.map(async (symbol) => {
      try {
        const url = `${base}?symbol=${encodeURIComponent(symbol)}&token=${encodeURIComponent(token)}`
        const res = await fetch(url, { cache: "no-store" })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const j = (await res.json()) as {
          c: number
          d: number
          dp: number
          h: number
          l: number
          o: number
          pc: number
          t?: number
        }
        return {
          symbol,
          price: num(j.c),
          changePercent: num(j.dp),
          high: num(j.h),
          low: num(j.l),
          source: "finnhub" as const,
          timestamp: Date.now(),
        }
      } catch (e: any) {
        return empty(symbol, "finnhub", e?.message ?? "Fetch error")
      }
    }),
  )
}

async function fetchTwelveDataQuotes(symbols: string[]) {
  const key = process.env.TWELVEDATA_API_KEY
  if (!key) {
    return symbols.map((symbol) => empty(symbol, "twelvedata", "Missing TWELVEDATA_API_KEY"))
  }
  const base = "https://api.twelvedata.com/quote"
  const url = `${base}?symbol=${encodeURIComponent(symbols.join(","))}&apikey=${encodeURIComponent(key)}`
  try {
    const res = await fetch(url, { cache: "no-store" })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const j = (await res.json()) as any
    const map: Record<string, any> = Array.isArray(j) || j?.symbol ? { [j.symbol ?? symbols[0]]: j } : j
    return symbols.map((symbol) => {
      const d = map[symbol]
      if (!d || d.code) return empty(symbol, "twelvedata", d?.message || "No data")
      return {
        symbol,
        price: num(d.price),
        changePercent: num(d.percent_change),
        high: num(d.high),
        low: num(d.low),
        source: "twelvedata" as const,
        timestamp: Date.now(),
      }
    })
  } catch (e: any) {
    return symbols.map((symbol) => empty(symbol, "twelvedata", e?.message ?? "Fetch error"))
  }
}

async function fetchAlphaVantageQuotes(symbols: string[]) {
  // Alpha Vantage free/demo: up to 5/min requests; "demo" key works for IBM/MSFT samples but is limited.
  const key = process.env.ALPHA_VANTAGE_API_KEY || "demo"
  const base = "https://www.alphavantage.co/query"
  return Promise.all(
    symbols.map(async (symbol) => {
      const url = `${base}?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(symbol)}&apikey=${encodeURIComponent(key)}`
      try {
        const res = await fetch(url, { cache: "no-store" })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const json = (await res.json()) as any
        const q = json?.["Global Quote"]
        if (!q) throw new Error(json?.Note || "No Global Quote")
        return {
          symbol,
          price: num(q["05. price"]),
          changePercent: percent(q["10. change percent"]),
          high: num(q["03. high"]),
          low: num(q["04. low"]),
          source: "alphavantage" as const,
          timestamp: Date.now(),
        }
      } catch (e: any) {
        return empty(symbol, "alphavantage", e?.message ?? "Fetch error")
      }
    }),
  )
}

// ---------------- Helpers ----------------
function num(v: any): number | null {
  const n = typeof v === "string" ? Number.parseFloat(v.replace(/[%,$]/g, "")) : Number(v)
  return Number.isFinite(n) ? n : null
}
function percent(v: any): number | null {
  if (v == null) return null
  const s = String(v).trim().replace("%", "")
  const n = Number.parseFloat(s)
  return Number.isFinite(n) ? n : null
}
function empty(symbol: string, source: Provider, error?: string) {
  return { symbol, price: null, changePercent: null, high: null, low: null, source, timestamp: Date.now(), error }
}
