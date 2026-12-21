import InteractivePortfolioLauncher from '@/components/ui/component';

const settings = {
  blurStrength: 6,
  showGreeting: true,
  showBio: true,
  defaultDockOpen: false,
};

export function Demo(props: Partial<typeof settings>) {
  const merged = { ...settings, ...props };
  return (
    <div className="flex w-full items-center justify-center p-4">
      <InteractivePortfolioLauncher
        blurStrength={merged.blurStrength}
        showGreeting={merged.showGreeting}
        showBio={merged.showBio}
        defaultDockOpen={merged.defaultDockOpen}
      />
    </div>
  );
}

export const demo = Demo;
export default Demo;