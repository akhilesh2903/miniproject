"use client"

import { useEffect, useState } from "react"

export default function ThemeToggle() {
  const [dark, setDark] = useState(false)

  useEffect(() => {
    try {
      const saved = localStorage.getItem("dsme_theme")
      const isDark = saved ? saved === "dark" : false
      setDark(isDark)
      document.documentElement.classList.toggle("dark", isDark)
    } catch {
      // ignore
    }
  }, [])

  function toggle() {
    const next = !dark
    setDark(next)
    document.documentElement.classList.toggle("dark", next)
    try {
      localStorage.setItem("dsme_theme", next ? "dark" : "light")
    } catch {
      // ignore
    }
  }

  return (
    <button
      onClick={toggle}
      aria-label="Toggle theme"
      className="text-sm px-3 py-1.5 rounded-md border border-border bg-gradient-to-r from-blue-600 to-green-600 text-white hover:opacity-90"
    >
      {dark ? "Light" : "Dark"}
    </button>
  )
}
