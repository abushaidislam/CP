"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { ArrowLeft } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();

  return (
    <main className="min-h-screen bg-background text-foreground flex flex-col justify-between p-6 font-sans">
      <header className="flex items-center justify-between max-w-5xl w-full mx-auto">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="h-8 rounded-md font-sans text-xs text-muted-foreground hover:text-foreground gap-1.5"
        >
          <Link href="/">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to Hub</span>
          </Link>
        </Button>

        <ThemeToggle className="size-8 rounded-md border border-border bg-card shadow-none" />
      </header>

      <section className="w-full max-w-[420px] mx-auto my-8 rounded-xl border border-border bg-card p-7 shadow-sm">
        <AuthCard
          redirectTo="/"
          onSuccess={() => {
            router.push("/");
            router.refresh();
          }}
        />
      </section>

      <footer className="text-center font-sans text-[11px] text-muted-foreground">
        Multi-tenant workspaces backed by row-level security.
      </footer>
    </main>
  );
}
