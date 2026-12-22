import { Volume2, VolumeX, X } from 'lucide-react';
import { audioManager } from '../../game/systems/AudioSystem';
import { useGameStore } from '../../store/gameStore';
import type { GraphicsQuality } from '../../types/game';

export function SettingsModal() {
  const open = useGameStore((s) => s.settingsOpen);
  const closeSettings = useGameStore((s) => s.closeSettings);
  const audio = useGameStore((s) => s.audio);
  const accessibility = useGameStore((s) => s.accessibility);
  const touchEnabled = useGameStore((s) => s.touchControlsEnabled);
  const setTouchEnabled = useGameStore((s) => s.setTouchControlsEnabled);
  const updateAudio = useGameStore((s) => s.updateAudioSettings);
  const updateAcc = useGameStore((s) => s.updateAccessibilitySettings);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Settings"
    >
      <div className="pixel-panel w-full max-w-md p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-700 pb-2">
          <h2 className="text-base font-bold text-amber-400">SETTINGS & ACCESSIBILITY</h2>
          <button
            type="button"
            onClick={closeSettings}
            className="pixel-btn p-1 bg-slate-800 text-slate-300 cursor-pointer"
            aria-label="Close settings"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Audio */}
        <div className="space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sky-300">Audio</span>
            <button
              type="button"
              onClick={() => {
                updateAudio({ muted: !audio.muted });
                audioManager.syncBackgroundMusic();
              }}
              className="pixel-btn px-2.5 py-1 bg-slate-800 text-slate-200 flex items-center gap-1 cursor-pointer"
            >
              {audio.muted ? (
                <VolumeX className="w-3.5 h-3.5 text-rose-400" />
              ) : (
                <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
              )}
              {audio.muted ? 'Muted' : 'Audio On'}
            </button>
          </div>

          <label className="flex items-center justify-between gap-3">
            <span className="text-slate-300">Music Volume</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={audio.musicVolume}
              onChange={(e) => {
                updateAudio({ musicVolume: Number(e.target.value) });
                audioManager.syncBackgroundMusic();
              }}
              className="w-40 accent-amber-500"
            />
          </label>

          <label className="flex items-center justify-between gap-3">
            <span className="text-slate-300">SFX Volume</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={audio.sfxVolume}
              onChange={(e) => updateAudio({ sfxVolume: Number(e.target.value) })}
              className="w-40 accent-amber-500"
            />
          </label>
        </div>

        {/* Graphics & Accessibility */}
        <div className="space-y-2 border-t border-slate-700 pt-3 text-xs">
          <div className="font-bold text-sky-300">Graphics & Accessibility</div>

          <div className="flex items-center justify-between">
            <span className="text-slate-300">Graphics Quality</span>
            <div className="flex gap-1">
              {(['low', 'medium', 'high'] as GraphicsQuality[]).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => updateAcc({ graphicsQuality: q })}
                  className={`pixel-btn px-2 py-1 text-[11px] uppercase cursor-pointer ${
                    accessibility.graphicsQuality === q
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <label className="flex items-center justify-between cursor-pointer py-0.5">
            <span className="text-slate-300">Reduced Motion</span>
            <input
              type="checkbox"
              checked={accessibility.reducedMotion}
              onChange={(e) => updateAcc({ reducedMotion: e.target.checked })}
              className="accent-amber-500"
            />
          </label>

          <label className="flex items-center justify-between cursor-pointer py-0.5">
            <span className="text-slate-300">Reduced Weather Particles</span>
            <input
              type="checkbox"
              checked={accessibility.reducedParticles}
              onChange={(e) => updateAcc({ reducedParticles: e.target.checked })}
              className="accent-amber-500"
            />
          </label>

          <label className="flex items-center justify-between cursor-pointer py-0.5">
            <span className="text-slate-300">Disable Typewriter Animation</span>
            <input
              type="checkbox"
              checked={accessibility.disableTypewriter}
              onChange={(e) => updateAcc({ disableTypewriter: e.target.checked })}
              className="accent-amber-500"
            />
          </label>

          <label className="flex items-center justify-between cursor-pointer py-0.5">
            <span className="text-slate-300">High-Contrast HUD</span>
            <input
              type="checkbox"
              checked={accessibility.highContrastHud}
              onChange={(e) => updateAcc({ highContrastHud: e.target.checked })}
              className="accent-amber-500"
            />
          </label>

          <label className="flex items-center justify-between cursor-pointer py-0.5">
            <span className="text-slate-300">On-Screen Touch Controls</span>
            <input
              type="checkbox"
              checked={touchEnabled}
              onChange={(e) => setTouchEnabled(e.target.checked)}
              className="accent-amber-500"
            />
          </label>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={closeSettings}
            className="pixel-btn px-4 py-1.5 bg-amber-500 text-slate-950 font-bold text-xs cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
