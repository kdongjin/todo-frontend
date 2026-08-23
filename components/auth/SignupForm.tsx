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
import { signup, type SignupPayload } from "@/lib/api/auth"
import { ApiError } from "@/lib/api/client"
import { getToken } from "@/lib/auth/token"
import { cn } from "@/lib/utils"
import { signupSchema, type SignupFormValues } from "@/lib/validation/auth"
import type { UserResponse } from "@/types/user"

export function SignupForm() {
  const router = useRouter()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<SignupFormValues>({ resolver: zodResolver(signupSchema) })

  useEffect(() => {
    if (getToken()) router.replace("/todos")
  }, [router])

  const mutation = useMutation<UserResponse, unknown, SignupPayload>({
    mutationFn: signup,
    onSuccess: () => {
      router.push("/login")
    },
    onError: (err) => {
      if (err instanceof ApiError) {
        if (err.fieldErrors) {
          Object.entries(err.fieldErrors).forEach(([field, message]) => {
            setError(field as keyof SignupFormValues, { message })
          })
        } else if (err.errorCode === "AUTH_002") {
          setError("email", { message: "이미 사용 중인 이메일입니다." })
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
    mutation.mutate({ email: values.email, password: values.password, name: values.name })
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
        <Label htmlFor="name">이름 (선택)</Label>
        <Input
          id="name"
          type="text"
          autoComplete="name"
          aria-invalid={!!errors.name}
          aria-describedby={errors.name ? "name-error" : undefined}
          {...register("name")}
        />
        {errors.name && (
          <p id="name-error" role="alert" className="text-sm text-destructive">
            {errors.name.message}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">비밀번호</Label>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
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

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="passwordConfirm">비밀번호 확인</Label>
        <Input
          id="passwordConfirm"
          type="password"
          autoComplete="new-password"
          aria-invalid={!!errors.passwordConfirm}
          aria-describedby={errors.passwordConfirm ? "passwordConfirm-error" : undefined}
          {...register("passwordConfirm")}
        />
        {errors.passwordConfirm && (
          <p id="passwordConfirm-error" role="alert" className="text-sm text-destructive">
            {errors.passwordConfirm.message}
          </p>
        )}
      </div>

      <Button type="submit" disabled={mutation.isPending} className="mt-2">
        <Loader2 className={cn("animate-spin", !mutation.isPending && "hidden")} />
        회원가입
      </Button>

      <p className="text-center text-sm text-muted-foreground">
        이미 계정이 있으신가요?{" "}
        <Link href="/login" className="text-primary underline-offset-4 hover:underline">
          로그인
        </Link>
      </p>
    </form>
  )
}
