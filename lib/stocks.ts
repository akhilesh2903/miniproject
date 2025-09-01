export const sectors = ["Technology", "Finance", "Healthcare", "Energy", "Consumer Goods"] as const
export type Sector = (typeof sectors)[number]

export type Ticker =
  | "AAPL"
  | "MSFT"
  | "GOOGL"
  | "JPM"
  | "BAC"
  | "C"
  | "PFE"
  | "JNJ"
  | "MRK"
  | "XOM"
  | "CVX"
  | "BP"
  | "PG"
  | "KO"
  | "PEP"

export const TICKERS_BY_SECTOR: Record<Sector, Ticker[]> = {
  Technology: ["AAPL", "MSFT", "GOOGL"],
  Finance: ["JPM", "BAC", "C"],
  Healthcare: ["PFE", "JNJ", "MRK"],
  Energy: ["XOM", "CVX", "BP"],
  "Consumer Goods": ["PG", "KO", "PEP"],
}

export const allTickers = Object.values(TICKERS_BY_SECTOR).flat()
