import { WeatherModeToggle } from "@/components/ui/component";
import type {
  WeatherMode,
  WeatherModeToggleSize,
} from "@/components/ui/component";

const settings = {
  defaultValue: "snow",
  size: "md",
  disabled: false,
};

const VALID_MODES: readonly WeatherMode[] = ["sun", "snow", "rain", "night"];
const VALID_SIZES: readonly WeatherModeToggleSize[] = ["sm", "md", "lg"];

export default function Demo(props: Partial<typeof settings>) {
  const config = { ...settings, ...props };

  const safeDefaultValue: WeatherMode = VALID_MODES.includes(
    config.defaultValue as WeatherMode
  )
    ? (config.defaultValue as WeatherMode)
    : "snow";

  const safeSize: WeatherModeToggleSize = VALID_SIZES.includes(
    config.size as WeatherModeToggleSize
  )
    ? (config.size as WeatherModeToggleSize)
    : "md";

  const safeDisabled = Boolean(config.disabled);

  return (
    <div className="flex min-h-[400px] w-full items-center justify-center bg-background p-8">
      <WeatherModeToggle
        defaultValue={safeDefaultValue}
        size={safeSize}
        disabled={safeDisabled}
      />
    </div>
  );
}