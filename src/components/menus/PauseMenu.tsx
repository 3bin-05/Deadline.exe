import { useGameStore } from '../../store/gameStore';

export function PauseMenu() {
  const screen = useGameStore((s) => s.screen);
  const campaignMode = useGameStore((s) => s.campaignMode);
  const difficulty = useGameStore((s) => s.difficulty);
  const setPaused = useGameStore((s) => s.setPaused);
  const openSettings = useGameStore((s) => s.openSettings);
  const saveCurrentGame = useGameStore((s) => s.saveCurrentGame);
  const resetCampaign = useGameStore((s) => s.resetCampaign);
  const returnToMainMenu = useGameStore((s) => s.returnToMainMenu);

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
        <p className="text-xs text-slate-400">
          Mode: {campaignMode === 'one_day_demo' ? '1-Day Demo' : '3-Day Campaign'} • Difficulty:{' '}
          {difficulty.toUpperCase()}
        </p>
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
            onClick={() => {
              const ok = saveCurrentGame(true);
              if (ok) setPaused(false);
            }}
            className="pixel-btn py-2 bg-emerald-600 text-white font-bold text-sm cursor-pointer"
          >
            Save Game
          </button>
          <button
            type="button"
            onClick={openSettings}
            className="pixel-btn py-2 bg-slate-800 text-slate-100 font-bold text-sm cursor-pointer"
          >
            Settings & Audio
          </button>
          <button
            type="button"
            onClick={() => resetCampaign('three_day', difficulty)}
            className="pixel-btn py-2 bg-slate-800 text-slate-100 font-bold text-sm cursor-pointer"
          >
            New 3-Day Campaign
          </button>
          <button
            type="button"
            onClick={() => resetCampaign('one_day_demo', difficulty)}
            className="pixel-btn py-2 bg-sky-900/70 text-sky-200 font-bold text-sm cursor-pointer"
          >
            New 1-Day Demo Run
          </button>
          <button
            type="button"
            onClick={returnToMainMenu}
            className="pixel-btn py-2 bg-slate-900 text-slate-300 text-xs cursor-pointer"
          >
            Return to Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}
