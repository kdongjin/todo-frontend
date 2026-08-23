"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useMutation } from "@tanstack/react-query"
import { Loader2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { login, type LoginPayload, type LoginResult } from "@/lib/api/auth"
import { ApiError } from "@/lib/api/client"
import { getToken, setToken } from "@/lib/auth/token"
import { cn } from "@/lib/utils"
import { loginSchema, type LoginFormValues } from "@/lib/validation/auth"

export function LoginForm() {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema) })

  useEffect(() => {
    if (getToken()) router.replace("/todos")
  }, [router])

  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    if (params.get("error") === "social") {
      // 쿼리스트링은 서버 렌더 시점에 알 수 없는 브라우저 전용 값이라 effect에서 동기화한다.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormError("소셜 로그인에 실패했습니다. 다시 시도해 주세요.")
      history.replaceState(null, "", "/login")
    }
  }, [])

  const mutation = useMutation<LoginResult, unknown, LoginPayload>({
    mutationFn: login,
    onSuccess: (res) => {
      setToken(res.accessToken)
      router.push("/todos")
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          Object.entries(err.fieldErrors).forEach(([field, message]) => {
            setError(field as keyof LoginFormValues, { message })
          })
        } else {
          setFormError(err.message)
        }
      } else {
        setFormError("요청 처리 중 오류가 발생했습니다.")
      }
    },
  })

  const onSubmit = handleSubmit((values) => {
    setFormError(null)
    mutation.mutate(values)
  })

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      {formError && (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">이메일</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          aria-invalid={!!errors.email}
          aria-describedby={errors.email ? "email-error" : undefined}
          {...register("email")}
        />
        {errors.email && (
          <p id="email-error" role="alert" className="text-sm text-destructive">
            {errors.email.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">비밀번호</Label>
        <Input
          id="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={!!errors.password}
          aria-describedby={errors.password ? "password-error" : undefined}
          {...register("password")}
        />
        {errors.password && (
          <p id="password-error" role="alert" className="text-sm text-destructive">
            {errors.password.message}
          </p>
        )}
      </div>

      <Button type="submit" disabled={mutation.isPending} className="mt-2">
        <Loader2 className={cn("animate-spin", !mutation.isPending && "hidden")} />
        로그인
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        계정이 없으신가요?{" "}
        <Link href="/signup" className="text-primary underline-offset-4 hover:underline">
          회원가입
        </Link>
      </p>
    </form>
  )
}
