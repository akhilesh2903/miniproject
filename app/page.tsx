"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

export default function Home() {
  const router = useRouter()

  useEffect(() => {
    try {
      const userRaw = localStorage.getItem("dsme_user")
      router.replace(userRaw ? "/dashboard" : "/login")
    } catch {
      router.replace("/login")
    }
  }, [router])

  return (
    <main className="min-h-dvh grid place-items-center">
      <p className="text-muted-foreground">Redirecting…</p>
    </main>
  )
}
