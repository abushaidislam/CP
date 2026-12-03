"use client";

import React, { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  isSoundEnabled,
  subscribeSoundPreference,
  toggleSoundEnabled,
} from "@/lib/sound/studio-sounds";
import { cn } from "@/lib/utils";

export interface SoundToggleProps {
  className?: string;
  iconClassName?: string;
}

/**
 * Header button that toggles Studio & MCP sound effects on or off.
 */
export function SoundToggle({ className, iconClassName }: SoundToggleProps) {
  const [enabled, setEnabled] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setEnabled(isSoundEnabled());
    setMounted(true);
    return subscribeSoundPreference(setEnabled);
  }, []);

  const effectiveEnabled = mounted ? enabled : true;
  const label = effectiveEnabled
    ? "Mute MCP & Studio sounds"
    : "Enable MCP & Studio sounds";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="outline"
          size="icon"
          onClick={() => setEnabled(toggleSoundEnabled())}
          aria-label={label}
          aria-pressed={effectiveEnabled}
          className={cn(
            "studio-icon-btn size-8 rounded-md border-border/80 bg-card/70 text-muted-foreground hover:text-foreground",
            className
          )}
        >
          {effectiveEnabled ? (
            <Volume2 className={cn("size-4", iconClassName)} aria-hidden="true" />
          ) : (
            <VolumeX className={cn("size-4 text-muted-foreground/60", iconClassName)} aria-hidden="true" />
          )}
          <span className="sr-only">{label}</span>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="font-sans text-xs">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
