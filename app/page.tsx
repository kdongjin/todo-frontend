"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

import { getToken, isTokenValid } from "@/lib/auth/token"

function LoadingGate() {
  return (
    <div className="flex min-h-svh items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-current border-t-transparent" />
    </div>
  )
}

export default function Home() {
  const router = useRouter()

  useEffect(() => {
    const token = getToken()
    router.replace(token && isTokenValid(token) ? "/todos" : "/login")
  }, [router])

  return <LoadingGate />
}
