"use client";

import React, { useEffect, useState } from "react";
import { SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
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
 * Header button that toggles Studio & MCP sound effects on or off
 * with a smooth blur/scale icon swap transition.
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
          variant="ghost"
          size="icon"
          onClick={() => setEnabled(toggleSoundEnabled())}
          aria-label={label}
          aria-pressed={effectiveEnabled}
          className={cn(
            "size-8 rounded-md text-muted-foreground hover:bg-accent hover:text-foreground",
            className
          )}
        >
          <span
            className="t-icon-swap size-4"
            data-state={effectiveEnabled ? "a" : "b"}
            aria-hidden="true"
          >
            <span className="t-icon" data-icon="a">
              <SpeakerHigh
                weight="duotone"
                className={cn("size-4", iconClassName)}
                aria-hidden="true"
              />
            </span>
            <span className="t-icon" data-icon="b">
              <SpeakerSlash
                weight="regular"
                className={cn("size-4 text-muted-foreground/70", iconClassName)}
                aria-hidden="true"
              />
            </span>
          </span>
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="font-sans text-xs">
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
