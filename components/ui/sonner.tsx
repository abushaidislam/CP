"use client"

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { useStudioStore } from "@/lib/store/studio-store"
import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  const appTheme = useStudioStore((s) => s.appTheme)
  const resolvedTheme: ToasterProps["theme"] =
    appTheme === "light" ? "light" : "dark"

  return (
    <Sonner
      theme={resolvedTheme}
      className="toaster group font-sans"
      toastOptions={{
        classNames: {
          toast:
            "group toast font-sans bg-popover/95 text-popover-foreground border border-border/80 shadow-[0_12px_36px_-8px_rgba(0,0,0,0.2)] dark:shadow-[0_16px_40px_-8px_rgba(0,0,0,0.65)] backdrop-blur-md rounded-xl px-4 py-3.5 items-start gap-3",
          icon: "mt-0.5 shrink-0",
          title: "font-sans text-[13px] font-medium leading-snug text-popover-foreground",
          description: "font-sans text-xs leading-relaxed text-muted-foreground mt-0.5",
          actionButton:
            "font-sans text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90 rounded-md px-2.5 py-1 transition-colors",
          cancelButton:
            "font-sans text-xs font-medium bg-secondary text-secondary-foreground hover:bg-secondary/80 rounded-md px-2.5 py-1 transition-colors",
          closeButton:
            "bg-popover text-muted-foreground border-border/80 hover:bg-accent hover:text-foreground transition-colors",
        },
      }}
      icons={{
        success: <CircleCheckIcon className="size-4 text-emerald-600 dark:text-emerald-400" />,
        info: <InfoIcon className="size-4 text-sky-600 dark:text-sky-400" />,
        warning: <TriangleAlertIcon className="size-4 text-amber-600 dark:text-amber-400" />,
        error: <OctagonXIcon className="size-4 text-rose-600 dark:text-rose-400" />,
        loading: <Loader2Icon className="size-4 animate-spin text-muted-foreground" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius-lg)",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
