"use client";

import * as React from "react";
import NumberWheelSwitch from "@/components/ui/component";

const settings = {
  defaultValue: 2500,
  min: 0,
  max: 2500,
  step: 1,
  visibleItems: 5,
  infinite: false,
  mode: "compact",
  size: "md",
  theme: "auto",
};

export interface NumberWheelSwitchDemoProps {
  defaultValue?: number;
  min?: number;
  max?: number;
  step?: number;
  visibleItems?: number;
  infinite?: boolean;
  mode?: string;
  size?: string;
  theme?: string;
}

export function Demo(props: NumberWheelSwitchDemoProps) {
  const merged = { ...settings, ...props };
  const resolvedVisible: 3 | 5 = merged.visibleItems === 3 ? 3 : 5;
  const resolvedMode: "compact" | "expanded" =
    merged.mode === "expanded" ? "expanded" : "compact";
  const resolvedSize: "sm" | "md" | "lg" =
    merged.size === "sm" || merged.size === "lg" ? merged.size : "md";
  const resolvedTheme: "auto" | "light" | "dark" =
    merged.theme === "light" || merged.theme === "dark" ? merged.theme : "auto";

  const [value, setValue] = React.useState<number>(merged.defaultValue);

  React.useEffect(() => {
    setValue(merged.defaultValue);
  }, [merged.defaultValue]);

  return (
    <div className="flex min-h-[260px] w-full items-center justify-center p-8">
      <NumberWheelSwitch
        value={value}
        onChange={setValue}
        min={merged.min}
        max={merged.max}
        step={merged.step}
        visibleItems={resolvedVisible}
        infinite={merged.infinite}
        mode={resolvedMode}
        size={resolvedSize}
        theme={resolvedTheme}
      />
    </div>
  );
}

export { Demo as demo };
export default Demo;
