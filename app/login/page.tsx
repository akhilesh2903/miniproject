"use client"

import type React from "react"
import { useState } from "react"
import { useRouter } from "next/navigation"
import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const demoTickers = [
  { s: "AAPL", p: 231.45, d: "+1.24%" },
  { s: "MSFT", p: 452.31, d: "-0.58%" },
  { s: "GOOGL", p: 182.77, d: "+0.91%" },
  { s: "AMZN", p: 212.64, d: "+0.34%" },
  { s: "TSLA", p: 241.03, d: "-1.12%" },
  { s: "JPM", p: 197.22, d: "+0.28%" },
  { s: "XOM", p: 116.48, d: "-0.22%" },
  { s: "PFE", p: 31.44, d: "+0.17%" },
]

function TickerStrip() {
  return (
    <div aria-hidden="true" className="relative w-full overflow-hidden rounded-md border bg-white/60 backdrop-blur">
      <motion.div
        className="flex gap-8 whitespace-nowrap px-4 py-2"
        initial={{ x: 0 }}
        animate={{ x: "-50%" }}
        transition={{ duration: 20, ease: "linear", repeat: Number.POSITIVE_INFINITY }}
      >
        {[...demoTickers, ...demoTickers].map((t, i) => {
          const isUp = t.d.startsWith("+")
          return (
            <div key={`${t.s}-${i}`} className="flex items-center gap-2">
              <span className="text-xs font-semibold text-foreground">{t.s}</span>
              <span className="text-xs text-muted-foreground">{t.p.toFixed(2)}</span>
              <span className={`text-xs ${isUp ? "text-green-600" : "text-red-600"}`}>{t.d}</span>
            </div>
          )
        })}
      </motion.div>
    </div>
  )
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function isValidPhone(phone: string) {
  const digits = phone.replace(/\D/g, "")
  return digits.length >= 7 && digits.length <= 15
}

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [error, setError] = useState("")

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    if (!isValidEmail(email)) return setError("Please enter a valid email.")
    if (!isValidPhone(phone)) return setError("Please enter a valid phone number.")
    localStorage.setItem("dsme_user", JSON.stringify({ email, phone, loggedInAt: new Date().toISOString() }))
    router.push("/dashboard")
  }

  return (
    <main className="relative min-h-dvh">
      {/* Background: subtle blue->green gradient */}
      <div className="pointer-events-none absolute inset-0 -z-10 bg-gradient-to-br from-blue-50 via-emerald-50 to-white" />

      {/* Decorative gradient glows */}
      <div className="pointer-events-none absolute -top-16 -left-24 -z-10 h-56 w-56 rounded-full bg-emerald-300/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-16 -right-24 -z-10 h-56 w-56 rounded-full bg-blue-300/20 blur-3xl" />

      <section className="mx-auto grid w-full max-w-5xl gap-6 px-4 py-8 md:py-12">
        {/* Header/branding */}
        <div className="text-center">
          <h1 className="text-pretty text-2xl font-semibold md:text-3xl">
            <span className="bg-gradient-to-r from-blue-600 to-emerald-600 bg-clip-text text-transparent">
              Daily Stock Market Email Alerts
            </span>
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Get a colorful, concise snapshot of your tracked stocks—right in your inbox (simulated).
          </p>
        </div>

        {/* Animated ticker strip */}
        <TickerStrip />

        {/* Split layout: hero copy + form card */}
        <div className="flex justify-center">
          {/* Login card with gradient accent border */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.05 }}
            className="w-full max-w-md"
          >
            <div className="mx-auto rounded-xl bg-gradient-to-br from-blue-600/20 to-emerald-600/20 p-[1px]">
              <Card className="rounded-xl bg-white/80 backdrop-blur">
                <CardHeader>
                  <CardTitle className="text-balance">Welcome back</CardTitle>
                  <CardDescription>Login with email and phone (stored in your browser only).</CardDescription>
                </CardHeader>
                <CardContent>
                  <form className="grid gap-4" onSubmit={onSubmit}>
                    <div className="grid gap-2">
                      <label htmlFor="email" className="text-sm font-medium">
                        Email
                      </label>
                      <input
                        id="email"
                        type="email"
                        className="h-10 w-full rounded-md border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/60"
                        placeholder="you@example.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
                    </div>

                    <div className="grid gap-2">
                      <label htmlFor="phone" className="text-sm font-medium">
                        Phone number
                      </label>
                      <input
                        id="phone"
                        type="tel"
                        className="h-10 w-full rounded-md border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/60"
                        placeholder="+1 555 123 4567"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        required
                      />
                    </div>

                    {error ? <p className="text-sm text-red-600">{error}</p> : null}

                    <Button
                      type="submit"
                      className="mt-2 bg-gradient-to-r from-blue-600 to-emerald-600 text-white shadow hover:from-blue-700 hover:to-emerald-700"
                    >
                      Login
                    </Button>

                    <p className="text-xs text-muted-foreground">
                      This demo saves data in localStorage. No backend is used.
                    </p>
                  </form>
                </CardContent>
              </Card>
            </div>
          </motion.div>
        </div>
      </section>
    </main>
  )
}
