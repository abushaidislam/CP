"use client";

import React, { useState } from "react";
import { toast } from "sonner";
import { AppLogo } from "@/components/ui/app-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  createSupabaseBrowserClient,
  isBrowserSupabaseConfigured,
} from "@/lib/supabase/client";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Mail,
} from "lucide-react";

export interface AuthCardProps {
  onSuccess?: () => void;
  redirectTo?: string;
  compact?: boolean;
}

type AuthMode = "signin" | "signup" | "magic";

export function AuthCard({
  onSuccess,
  redirectTo = "/",
  compact = false,
}: AuthCardProps) {
  const [mode, setMode] = useState<AuthMode>("signin");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [oauthLoading, setOauthLoading] = useState<"github" | "google" | null>(
    null
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const isConfigured = isBrowserSupabaseConfigured();

  const handleOAuth = async (provider: "github" | "google") => {
    if (!isConfigured) {
      setErrorMessage("Supabase Auth environment variables are not configured.");
      return;
    }
    setErrorMessage(null);
    setNoticeMessage(null);
    setOauthLoading(provider);

    try {
      const supabase = createSupabaseBrowserClient();
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const callbackUrl = `${origin}/auth/callback?next=${encodeURIComponent(
        redirectTo
      )}`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: callbackUrl },
      });

      if (error) {
        setErrorMessage(
          error.message.includes("provider is not enabled")
            ? `${provider === "github" ? "GitHub" : "Google"} OAuth is not enabled in Supabase Auth yet. Use email & password or magic link below.`
            : error.message
        );
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "OAuth sign-in failed."
      );
    } finally {
      setOauthLoading(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfigured) {
      setErrorMessage("Supabase Auth environment variables are not configured.");
      return;
    }

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMessage("Please enter your work email.");
      return;
    }

    setErrorMessage(null);
    setNoticeMessage(null);
    setIsSubmitting(true);

    try {
      const supabase = createSupabaseBrowserClient();
      const origin =
        typeof window !== "undefined" ? window.location.origin : "";
      const callbackUrl = `${origin}/auth/callback?next=${encodeURIComponent(
        redirectTo
      )}`;

      if (mode === "magic") {
        const { error } = await supabase.auth.signInWithOtp({
          email: cleanEmail,
          options: { emailRedirectTo: callbackUrl },
        });
        if (error) {
          setErrorMessage(error.message);
          return;
        }
        setNoticeMessage(
          `Magic sign-in link sent to ${cleanEmail}. Check your inbox.`
        );
        return;
      }

      if (mode === "signup") {
        if (password.length < 8) {
          setErrorMessage("Password must be at least 8 characters.");
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: callbackUrl,
            data: {
              full_name: fullName.trim() || cleanEmail.split("@")[0],
            },
          },
        });
        if (error) {
          setErrorMessage(error.message);
          return;
        }
        if (data.session) {
          toast.success("Welcome to Component Studio.");
          onSuccess?.();
        } else {
          setNoticeMessage(
            `Confirmation email sent to ${cleanEmail}. Verify your email to activate your workspace.`
          );
        }
        return;
      }

      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });
      if (error) {
        setErrorMessage(error.message);
        return;
      }
      toast.success("Signed in.");
      onSuccess?.();
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : "Authentication failed."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 font-sans">
      {/* Calm Notion / Vercel header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <AppLogo size="sm" className="size-7 shrink-0" />
          <Badge variant="eyebrow">Workspace Auth</Badge>
        </div>
        <div className="space-y-1">
          <h2
            className={
              compact
                ? "font-sans text-lg font-semibold tracking-tight text-foreground"
                : "font-sans text-xl font-semibold tracking-tight text-foreground"
            }
          >
            {mode === "signup"
              ? "Create your workspace"
              : "Sign in to Component Studio"}
          </h2>
          <p className="font-sans text-sm text-muted-foreground leading-relaxed">
            Sync private component registries, invite teammates, and manage
            client portals.
          </p>
        </div>
      </div>

      {/* OAuth Providers */}
      <div className="grid grid-cols-2 gap-2.5">
        <Button
          type="button"
          variant="outline"
          disabled={Boolean(oauthLoading) || isSubmitting}
          onClick={() => handleOAuth("github")}
          className="h-9 rounded-md border-border bg-background hover:bg-accent font-sans text-[13px] font-medium gap-2"
        >
          {oauthLoading === "github" ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-4 fill-current"
            >
              <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.11.78-.25.78-.55 0-.27-.01-1.18-.02-2.14-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.47.11-3.06 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.21-1.49 3.18-1.18 3.18-1.18.63 1.59.23 2.77.11 3.06.74.81 1.19 1.83 1.19 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.67.79.55A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
            </svg>
          )}
          <span>GitHub</span>
        </Button>

        <Button
          type="button"
          variant="outline"
          disabled={Boolean(oauthLoading) || isSubmitting}
          onClick={() => handleOAuth("google")}
          className="h-9 rounded-md border-border bg-background hover:bg-accent font-sans text-[13px] font-medium gap-2"
        >
          {oauthLoading === "google" ? (
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          ) : (
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-4"
            >
              <path
                fill="currentColor"
                d="M21.8 12.23c0-.72-.06-1.41-.18-2.08H12v3.94h5.49a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.05-4.4 3.05-7.5Z"
              />
              <path
                fill="currentColor"
                d="M12 22c2.76 0 5.07-.91 6.76-2.47l-3.3-2.56c-.91.61-2.08.98-3.46.98-2.66 0-4.91-1.8-5.71-4.21H2.88v2.64A10 10 0 0 0 12 22Z"
              />
              <path
                fill="currentColor"
                d="M6.29 13.74A6 6 0 0 1 5.98 12c0-.61.11-1.2.31-1.74V7.62H2.88A10 10 0 0 0 2 12c0 1.61.39 3.14 1.08 4.38l3.21-2.64Z"
              />
              <path
                fill="currentColor"
                d="M12 6.05c1.5 0 2.85.52 3.91 1.53l2.93-2.93C17.07 2.99 14.76 2 12 2A10 10 0 0 0 2.88 7.62l3.41 2.64C7.09 7.85 9.34 6.05 12 6.05Z"
              />
            </svg>
          )}
          <span>Google</span>
        </Button>
      </div>

      <div className="relative flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="font-sans text-xs text-muted-foreground">
          or continue with email
        </span>
        <Separator className="flex-1" />
      </div>

      {/* Mode Switcher */}
      <Tabs
        value={mode}
        onValueChange={(val) => {
          setMode(val as AuthMode);
          setShowPassword(false);
          setErrorMessage(null);
          setNoticeMessage(null);
        }}
        className="w-full"
      >
        <TabsList className="grid w-full grid-cols-3 h-9 rounded-lg bg-muted p-1">
          <TabsTrigger
            value="signin"
            className="rounded-md font-sans text-[13px]"
          >
            Sign in
          </TabsTrigger>
          <TabsTrigger
            value="signup"
            className="rounded-md font-sans text-[13px]"
          >
            Create account
          </TabsTrigger>
          <TabsTrigger
            value="magic"
            className="rounded-md font-sans text-[13px]"
          >
            Magic link
          </TabsTrigger>
        </TabsList>

        <TabsContent value={mode} className="mt-4">
          <form onSubmit={handleEmailSubmit} className="flex flex-col gap-4">
            {mode === "signup" && (
              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="auth-full-name"
                  className="font-sans text-[13px] font-medium text-foreground"
                >
                  Full name
                </Label>
                <Input
                  id="auth-full-name"
                  type="text"
                  autoComplete="name"
                  placeholder="Alex Rivera"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="h-9 rounded-md font-sans text-sm md:text-[13px] bg-background"
                />
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <Label
                htmlFor="auth-email"
                className="font-sans text-[13px] font-medium text-foreground"
              >
                Work email
              </Label>
              <Input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                placeholder="you@company.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-9 rounded-md font-sans text-sm md:text-[13px] bg-background"
              />
            </div>

            {mode !== "magic" && (
              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="auth-password"
                  className="font-sans text-[13px] font-medium text-foreground"
                >
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={mode === "signup" ? 8 : 1}
                    autoComplete={
                      mode === "signup" ? "new-password" : "current-password"
                    }
                    placeholder={
                      mode === "signup"
                        ? "Minimum 8 characters"
                        : "Enter your password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="h-9 pr-9 rounded-md font-sans text-sm md:text-[13px] bg-background"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-1 top-1/2 -translate-y-1/2 size-7 rounded-md text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? (
                      <EyeOff className="size-3.5" aria-hidden="true" />
                    ) : (
                      <Eye className="size-3.5" aria-hidden="true" />
                    )}
                  </Button>
                </div>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 font-sans text-[13px] text-destructive"
              >
                {errorMessage}
              </div>
            )}

            {noticeMessage && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 font-sans text-[13px] text-emerald-700 dark:text-emerald-400"
              >
                <CheckCircle2
                  className="size-4 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{noticeMessage}</span>
              </div>
            )}

            <Button
              type="submit"
              disabled={isSubmitting || Boolean(oauthLoading)}
              className="mt-1 h-9 w-full rounded-md font-sans text-[13px] font-medium gap-1.5"
            >
              {isSubmitting ? (
                <>
                  <Loader2
                    className="size-4 animate-spin"
                    aria-hidden="true"
                  />
                  <span>Please wait...</span>
                </>
              ) : mode === "magic" ? (
                <>
                  <Mail className="size-4" aria-hidden="true" />
                  <span>Send magic link</span>
                </>
              ) : mode === "signup" ? (
                <>
                  <span>Create workspace account</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </>
              ) : (
                <>
                  <span>Continue</span>
                  <ArrowRight className="size-4" aria-hidden="true" />
                </>
              )}
            </Button>
          </form>
        </TabsContent>
      </Tabs>
    </div>
  );
}
