"use client";

import * as React from "react";
import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Info,
  Loader2,
  LockKeyhole,
  Mail,
} from "lucide-react";
import { cn } from "cn";
import {
  loginAdmin,
  type LoginActionState,
  type LoginFieldErrors,
} from "@/app/actions/auth";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface LoginNotice {
  variant: "error" | "info";
  message: string;
}

interface LoginFormProps {
  initialNotice?: LoginNotice | null;
}

const INITIAL_STATE: LoginActionState = {
  status: "idle",
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm({ initialNotice }: LoginFormProps) {
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(
    loginAdmin,
    INITIAL_STATE
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [clientErrors, setClientErrors] = useState<LoginFieldErrors>({});

  const isSuccess = state.status === "success";
  const isBusy = isPending || isSuccess;

  useEffect(() => {
    if (state.status === "success") {
      router.replace("/dashboard");
      router.refresh();
    }
  }, [state.status, router]);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const trimmedEmail = email.trim();
    const nextErrors: LoginFieldErrors = {};

    if (!trimmedEmail) {
      nextErrors.email = "Email wajib diisi.";
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      nextErrors.email = "Format email tidak valid.";
    }

    if (!password) {
      nextErrors.password = "Kata sandi wajib diisi.";
    }

    if (nextErrors.email || nextErrors.password) {
      event.preventDefault();
      setClientErrors(nextErrors);
      return;
    }

    setClientErrors({});
  }

  const emailError = clientErrors.email ?? state.fieldErrors?.email;
  const passwordError = clientErrors.password ?? state.fieldErrors?.password;

  const activeBanner =
    state.status === "error" && state.message
      ? { variant: "error" as const, message: state.message }
      : state.status === "success" && state.message
        ? { variant: "success" as const, message: state.message }
        : initialNotice ?? null;

  return (
    <Card className="w-full">
      <CardHeader className="space-y-4">
        <BrandLogo href={undefined} subtitle="Admin Console" />
        <div className="space-y-1">
          <CardTitle className="text-lg font-semibold tracking-tight">
            Selamat Datang Kembali
          </CardTitle>
          <CardDescription className="text-xs leading-relaxed">
            Masuk dengan akun administrator untuk mengelola platform RateHub.
          </CardDescription>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {activeBanner ? (
          <div
            role={activeBanner.variant === "error" ? "alert" : "status"}
            className={cn(
              "flex items-start gap-2.5 rounded-lg border p-3 text-xs leading-relaxed",
              activeBanner.variant === "error"
                ? "border-destructive/30 bg-destructive/10 text-destructive"
                : activeBanner.variant === "success"
                  ? "border-border bg-muted/60 text-foreground"
                  : "border-border bg-muted/40 text-muted-foreground"
            )}
          >
            {activeBanner.variant === "error" ? (
              <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
            ) : activeBanner.variant === "success" ? (
              <CheckCircle2 className="mt-0.5 size-3.5 shrink-0" />
            ) : (
              <Info className="mt-0.5 size-3.5 shrink-0 text-foreground" />
            )}
            <span>{activeBanner.message}</span>
          </div>
        ) : null}

        <form
          action={formAction}
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4"
        >
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-xs font-medium">
              Email Admin
            </Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="email"
                name="email"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (clientErrors.email) {
                    setClientErrors((prev) => ({ ...prev, email: undefined }));
                  }
                }}
                placeholder="nama@domain.com"
                autoComplete="email"
                aria-invalid={Boolean(emailError)}
                aria-describedby={emailError ? "email-error" : undefined}
                disabled={isBusy}
                className="pl-8"
              />
            </div>
            {emailError ? (
              <p id="email-error" className="text-xs text-destructive">
                {emailError}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="password" className="text-xs font-medium">
              Kata Sandi
            </Label>
            <div className="relative">
              <LockKeyhole className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (clientErrors.password) {
                    setClientErrors((prev) => ({
                      ...prev,
                      password: undefined,
                    }));
                  }
                }}
                placeholder="Masukkan kata sandi"
                autoComplete="current-password"
                aria-invalid={Boolean(passwordError)}
                aria-describedby={passwordError ? "password-error" : undefined}
                disabled={isBusy}
                className="pr-9 pl-8"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                onClick={() => setShowPassword((prev) => !prev)}
                disabled={isBusy}
                aria-label={
                  showPassword
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
                className="absolute top-1/2 right-1.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="size-3.5" />
                ) : (
                  <Eye className="size-3.5" />
                )}
              </Button>
            </div>
            {passwordError ? (
              <p id="password-error" className="text-xs text-destructive">
                {passwordError}
              </p>
            ) : null}
          </div>

          <Button type="submit" disabled={isBusy} className="w-full">
            {isBusy ? (
              <>
                <Loader2 className="size-3.5 animate-spin" />
                <span>
                  {isSuccess ? "Mengalihkan..." : "Memverifikasi..."}
                </span>
              </>
            ) : (
              <span>Masuk ke Dashboard</span>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
