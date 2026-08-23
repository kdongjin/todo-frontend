"use client"

import { useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"

import { setToken } from "@/lib/auth/token"

export default function OAuth2CallbackPage() {
  const router = useRouter()
  const handledRef = useRef(false)

  useEffect(() => {
    if (handledRef.current) return
    handledRef.current = true

    const hash = window.location.hash.startsWith("#") ? window.location.hash.slice(1) : ""
    const params = new URLSearchParams(hash)
    const token = params.get("token")
    const error = params.get("error")

    history.replaceState(null, "", "/oauth2/callback")

    if (token) {
      setToken(token)
      router.replace("/todos")
    } else if (error) {
      router.replace("/login?error=social")
    } else {
      router.replace("/login")
    }
  }, [router])

  return (
    <div className="flex min-h-screen items-center justify-center">
      <Loader2 className="animate-spin text-muted-foreground" size={32} />
    </div>
  )
}
