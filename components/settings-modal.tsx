"use client"

import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"

export default function SettingsModal({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
}) {
  const [apiKey, setApiKey] = useState("")

  useEffect(() => {
    if (open) {
      try {
        setApiKey(localStorage.getItem("dsme_api_key") || "")
      } catch {
        setApiKey("")
      }
    }
  }, [open])

  const saveKey = () => {
    try {
      if (apiKey.trim()) {
        localStorage.setItem("dsme_api_key", apiKey.trim())
      } else {
        localStorage.removeItem("dsme_api_key")
      }
    } catch {
      // ignore
    }
    onOpenChange(false)
  }

  const useDemo = () => {
    try {
      localStorage.removeItem("dsme_api_key")
    } catch {
      // ignore
    }
    setApiKey("")
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          key="settings"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 grid place-items-center p-4"
          onClick={() => onOpenChange(false)}
          aria-modal
          role="dialog"
        >
          <div className="absolute inset-0 bg-black/40" />
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="relative z-10 w-full max-w-lg rounded-md border bg-background p-4 shadow-lg"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2">
              <h3 className="text-lg font-semibold">Settings</h3>
              <p className="text-sm text-muted-foreground">
                Add your Alpha Vantage API key to reduce rate limits. The demo key is used if you leave this blank.
              </p>
            </div>

            <div className="grid gap-2">
              <label htmlFor="apiKey" className="text-sm font-medium">
                Alpha Vantage API Key
              </label>
              <input
                id="apiKey"
                type="text"
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
                placeholder="Enter your key (optional)"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Your key is stored locally in your browser and never leaves your device.
              </p>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <button
                onClick={saveKey}
                className="h-9 rounded-md bg-primary px-3 text-sm text-primary-foreground hover:opacity-90"
              >
                Save
              </button>
              <button onClick={useDemo} className="h-9 rounded-md border px-3 text-sm hover:bg-accent">
                Use demo key
              </button>
              <button onClick={() => onOpenChange(false)} className="h-9 rounded-md border px-3 text-sm">
                Close
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
