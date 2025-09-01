"use client"

import { motion } from "framer-motion"
import { Button } from "@/components/ui/button"
import { useRouter } from "next/navigation"
import { useState } from "react"
import SettingsModal from "@/components/settings-modal"
import ThemeToggle from "@/components/theme-toggle"

export default function Navbar({ onLogout }: { onLogout?: () => void }) {
  const router = useRouter()
  const [openSettings, setOpenSettings] = useState(false)

  const handleLogout = () => {
    try {
      localStorage.removeItem("dsme_user")
      localStorage.removeItem("dsme_selected")
      localStorage.removeItem("dsme_quote_cache")
    } finally {
      onLogout?.()
      router.replace("/login")
    }
  }

  return (
    <>
      <motion.header
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2 }}
        className="border-b bg-background"
      >
        <div className="container mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 rounded bg-gradient-to-r from-blue-600 to-green-600" aria-hidden />
            <p className="font-medium">Daily Stock Alerts</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" onClick={() => router.push("/dashboard")}>
              Dashboard
            </Button>
            <ThemeToggle />
            <Button variant="outline" onClick={() => setOpenSettings(true)}>
              Settings
            </Button>
            <Button variant="outline" onClick={handleLogout}>
              Logout
            </Button>
          </div>
        </div>
      </motion.header>

      <SettingsModal open={openSettings} onOpenChange={setOpenSettings} />
    </>
  )
}
