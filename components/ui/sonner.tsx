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
            "group toast font-sans bg-popover text-popover-foreground border border-border shadow-[0_2px_8px_rgba(0,0,0,0.05),0_8px_24px_-6px_rgba(0,0,0,0.08)] dark:shadow-[0_8px_28px_-6px_rgba(0,0,0,0.72)] rounded-xl px-4 py-3.5 items-start gap-3 transition-[border-color,transform] duration-200 ease-smooth-out",
          icon: "mt-[3px] shrink-0",
          title:
            "font-sans text-[13px] font-normal leading-[1.6] tracking-[-0.008em] [word-spacing:0.015em] text-muted-foreground",
          description:
            "font-sans text-xs font-normal leading-[1.55] tracking-[-0.005em] [word-spacing:0.01em] text-muted-foreground/85 mt-1",
          actionButton:
            "font-sans text-xs font-medium tracking-[-0.005em] bg-primary text-primary-foreground hover:opacity-90 rounded-md px-2.5 py-1 transition-opacity",
          cancelButton:
            "font-sans text-xs font-medium tracking-[-0.005em] bg-secondary text-secondary-foreground hover:bg-accent rounded-md px-2.5 py-1 transition-colors",
          closeButton:
            "bg-popover text-muted-foreground border-border hover:bg-accent hover:text-foreground transition-colors",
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
