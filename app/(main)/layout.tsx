"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

import { Header } from "@/components/common/Header"
import { getToken, isTokenValid, removeToken } from "@/lib/auth/token"

function LoadingGate() {
  return (
    <div className="flex min-h-svh items-center justify-center">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-current border-t-transparent" />
    </div>
  )
}

export default function MainLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [status, setStatus] = useState<"checking" | "authorized">("checking")

  useEffect(() => {
    const token = getToken()
    if (!token || !isTokenValid(token)) {
      removeToken()
      router.replace("/login")
      return
    }
    // localStorage는 React 외부 시스템이라 클라이언트 마운트 후에만 판정 가능하다.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- 비인증 콘텐츠 플래시 방지를 위한 의도된 게이트 상태 전환
    setStatus("authorized")
  }, [router])

  if (status !== "authorized") {
    return <LoadingGate />
  }

  return (
    <>
      <Header />
      <main>{children}</main>
    </>
  )
}
