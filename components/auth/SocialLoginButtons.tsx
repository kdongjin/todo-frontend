"use client"

import { Button } from "@/components/ui/button"

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL

function goToProvider(provider: "google" | "kakao") {
  window.location.href = `${API_BASE_URL}/oauth2/authorization/${provider}`
}

export function SocialLoginButtons() {
  return (
    <div className="flex flex-col gap-2">
      <Button type="button" variant="outline" className="w-full" onClick={() => goToProvider("google")}>
        Google로 계속하기
      </Button>
      <Button type="button" variant="outline" className="w-full" onClick={() => goToProvider("kakao")}>
        Kakao로 계속하기
      </Button>
    </div>
  )
}
