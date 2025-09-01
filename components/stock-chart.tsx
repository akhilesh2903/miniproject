"use client"

import useSWR from "swr"
import { Line, LineChart, XAxis, YAxis, ResponsiveContainer } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"

type Point = { date: string; close: number }
const fetcher = (url: string) => fetch(url).then((r) => r.json())

export default function StockChart({ symbol, isUp }: { symbol: string; isUp: boolean }) {
  const { data } = useSWR<{ symbol: string; points: Point[] }>(
    `/api/history?symbol=${encodeURIComponent(symbol)}&limit=10`,
    fetcher,
    { revalidateOnFocus: false, refreshInterval: 5 * 60_000 },
  )

  const color = isUp ? "rgb(22,163,74)" /* green-600 */ : "rgb(220,38,38)" /* red-600 */

  return (
    <ChartContainer
      config={{
        close: { label: "Close", color },
      }}
      className="h-full w-full"
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data?.points || []}>
          <XAxis dataKey="date" hide />
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <ChartTooltip content={<ChartTooltipContent />} />
          <Line
            type="monotone"
            dataKey="close"
            stroke="var(--color-close)"
            strokeWidth={2}
            dot={false}
            isAnimationActive={false}
          />
        </LineChart>
      </ResponsiveContainer>
    </ChartContainer>
  )
}
