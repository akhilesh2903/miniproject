import useSWR from "swr"

export type Provider = "alphavantage" | "finnhub" | "twelvedata"

export type Quote = {
  symbol: string
  price: number | null
  changePercent: number | null
  high: number | null
  low: number | null
  source: Provider
  timestamp: number
  error?: string
}

const fetcher = (url: string) => fetch(url).then((r) => r.json())

export function useQuotes(symbols: string[], provider: Provider = "alphavantage") {
  const key =
    symbols.length > 0 ? `/api/quote?symbol=${encodeURIComponent(symbols.join(","))}&provider=${provider}` : null

  const { data, error, isLoading, mutate } = useSWR<{ provider: Provider; results: Quote[] }>(key, fetcher, {
    refreshInterval: 30_000,
    revalidateOnFocus: true,
  })

  return {
    provider: data?.provider ?? provider,
    quotes: data?.results ?? [],
    isLoading,
    isError: Boolean(error),
    refresh: mutate,
  }
}
