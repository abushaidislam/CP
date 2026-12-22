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
    <main className="min-h-screen bg-background text-foreground flex flex-col justify-between font-sans">
      <header className="h-14 max-w-5xl w-full mx-auto flex items-center justify-between px-4 sm:px-6">
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="h-8 rounded-md font-sans text-[13px] text-muted-foreground hover:text-foreground gap-1.5"
        >
          <Link href="/">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            <span>Back to Hub</span>
          </Link>
        </Button>

        <ThemeToggle className="size-8 rounded-md border-0 bg-transparent shadow-none text-muted-foreground hover:bg-accent hover:text-foreground" />
      </header>

      <section className="w-full max-w-[420px] mx-auto my-8 px-4 sm:px-0">
        <div className="rounded-xl border border-border bg-card p-8 shadow-sm">
          <AuthCard
            redirectTo="/"
            onSuccess={() => {
              router.push("/");
              router.refresh();
            }}
          />
        </div>
      </section>

      <footer className="px-4 py-6 text-center font-sans text-xs text-muted-foreground">
        Multi-tenant workspaces backed by row-level security.
      </footer>
    </main>
  );
}
