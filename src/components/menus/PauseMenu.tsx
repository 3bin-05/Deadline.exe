import { useGameStore } from '../../store/gameStore';

export function PauseMenu() {
  const screen = useGameStore((s) => s.screen);
  const setPaused = useGameStore((s) => s.setPaused);
  const resetCampaign = useGameStore((s) => s.resetCampaign);

  if (screen !== 'paused') return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Pause Menu"
    >
      <div className="pixel-panel w-full max-w-sm p-6 space-y-4 text-center">
        <h2 className="text-lg font-bold text-amber-400">GAME PAUSED</h2>
        <p className="text-xs text-slate-400">Simulation clock is frozen while paused.</p>
        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={() => setPaused(false)}
            className="pixel-btn py-2 bg-amber-500 text-slate-950 font-bold text-sm cursor-pointer"
          >
            Resume
          </button>
          <button
            type="button"
            onClick={() => resetCampaign('three_day', 'balanced')}
            className="pixel-btn py-2 bg-slate-800 text-slate-100 font-bold text-sm cursor-pointer"
          >
            Restart Campaign
          </button>
        </div>
      </div>
    </div>
  );
}
