import type { NextRequest } from "next/server"

const API_KEY = process.env.ALPHA_VANTAGE_API_KEY || "demo"

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url)
  const symbol = searchParams.get("symbol")
  const limit = Math.max(7, Math.min(10, Number(searchParams.get("limit") || 10)))

  if (!symbol) {
    return new Response(JSON.stringify({ error: "Missing symbol" }), { status: 400 })
  }

  const url = `https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol=${encodeURIComponent(
    symbol,
  )}&apikey=${API_KEY}&outputsize=compact`

  try {
    const res = await fetch(url, { cache: "no-store" })
    if (!res.ok) {
      return new Response(JSON.stringify({ error: `Upstream error ${res.status}` }), { status: 502 })
    }
    const json = await res.json()
    const series = json["Time Series (Daily)"] || {}

    const points = Object.entries(series)
      .map(([date, v]: any) => ({ date, close: Number(v["4. close"]) }))
      .sort((a, b) => (a.date < b.date ? -1 : 1))
      .slice(-limit)

    return new Response(JSON.stringify({ symbol, points }), {
      headers: { "content-type": "application/json", "cache-control": "no-store" },
    })
  } catch (e: any) {
    return new Response(JSON.stringify({ error: e?.message ?? "Fetch error" }), { status: 500 })
  }
}
