import { useState } from 'react';
import { Award, BookOpen, HelpCircle, Play, RotateCcw, Settings } from 'lucide-react';
import { audioManager } from '../../game/systems/AudioSystem';
import { useGameStore } from '../../store/gameStore';
import type { CampaignMode, DifficultyMode } from '../../types/game';

export function MainMenu() {
  const screen = useGameStore((s) => s.screen);
  const bestScore = useGameStore((s) => s.bestScore);
  const unlockedEndings = useGameStore((s) => s.unlockedEndings);
  const hasSavedGame = useGameStore((s) => s.hasSavedGame);
  const startNewCampaign = useGameStore((s) => s.resetCampaign);
  const continueSavedGame = useGameStore((s) => s.continueSavedGame);
  const openSettings = useGameStore((s) => s.openSettings);

  const [mode, setMode] = useState<CampaignMode>('three_day');
  const [difficulty, setDifficulty] = useState<DifficultyMode>('balanced');
  const [panel, setPanel] = useState<'main' | 'howto' | 'credits'>('main');

  if (screen !== 'menu') return null;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#090d16]/80 backdrop-blur-[2px] p-4"
      role="region"
      aria-label="Main Menu"
    >
      <div className="pixel-panel w-full max-w-lg p-6 space-y-5">
        <div className="text-center space-y-1.5 border-b border-slate-700 pb-4">
          <div className="inline-block px-2 py-0.5 text-[10px] font-bold bg-amber-500/20 border border-amber-400 text-amber-300 tracking-widest">
            LARPATHON 2026 • STUDENT SURVIVAL RPG
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-wider text-amber-400">
            DEADLINE<span className="text-sky-400">.EXE</span>
          </h1>
          <p className="text-xs text-slate-300 italic">
            Everything is due. Time isn&apos;t unlimited.
          </p>
          {(bestScore > 0 || unlockedEndings.length > 0) && (
            <div className="flex items-center justify-center gap-4 pt-1 text-[11px] text-emerald-300">
              <span className="flex items-center gap-1">
                <Award className="w-3.5 h-3.5" /> Best Score: {bestScore}/100
              </span>
              <span>Endings Unlocked: {unlockedEndings.length}/6</span>
            </div>
          )}
        </div>

        {panel === 'main' && (
          <div className="space-y-4">
            {/* Mode & Difficulty selectors */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Campaign</div>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => setMode('three_day')}
                    className={`pixel-btn flex-1 py-1.5 text-[11px] cursor-pointer ${
                      mode === 'three_day'
                        ? 'bg-sky-500 text-slate-950 font-bold'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    3-Day Story
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('one_day_demo')}
                    className={`pixel-btn flex-1 py-1.5 text-[11px] cursor-pointer ${
                      mode === 'one_day_demo'
                        ? 'bg-sky-500 text-slate-950 font-bold'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    1-Day Demo
                  </button>
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[10px] text-slate-400 uppercase font-bold">Difficulty</div>
                <div className="flex gap-1">
                  {(['relaxed', 'balanced', 'crunch'] as DifficultyMode[]).map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setDifficulty(d)}
                      className={`pixel-btn flex-1 py-1.5 text-[10px] uppercase cursor-pointer ${
                        difficulty === d
                          ? 'bg-amber-500 text-slate-950 font-bold'
                          : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => {
                  startNewCampaign(mode, difficulty, Date.now() % 100000000);
                  audioManager.syncBackgroundMusic('bedroom');
                }}
                className="pixel-btn py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                New Game
              </button>

              {hasSavedGame && (
                <button
                  type="button"
                  onClick={() => {
                    continueSavedGame();
                    audioManager.syncBackgroundMusic();
                  }}
                  className="pixel-btn py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Continue Saved Run
                </button>
              )}

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPanel('howto')}
                  className="pixel-btn py-2 bg-slate-800 text-slate-200 text-xs flex items-center justify-center gap-1 cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  Controls
                </button>
                <button
                  type="button"
                  onClick={openSettings}
                  className="pixel-btn py-2 bg-slate-800 text-slate-200 text-xs flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5" />
                  Settings
                </button>
                <button
                  type="button"
                  onClick={() => setPanel('credits')}
                  className="pixel-btn py-2 bg-slate-800 text-slate-200 text-xs flex items-center justify-center gap-1 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Credits
                </button>
              </div>
            </div>
          </div>
        )}

        {panel === 'howto' && (
          <div className="space-y-3 text-xs text-slate-300">
            <h2 className="text-sm font-bold text-amber-400">How to Survive the Week</h2>
            <ul className="space-y-1.5 list-disc pl-4">
              <li>
                <strong>Move:</strong> WASD / Arrow Keys (hold <strong>Shift</strong> to sprint, or
                enable Touch Joystick).
              </li>
              <li>
                <strong>Interact (E):</strong> Approach beds, desks, laptops, noticeboards, doors,
                and classmates.
              </li>
              <li>
                <strong>Phone (F) & Tasks (Tab):</strong> Check messages, delegate modules to Arjun,
                toggle Focus Mode, and track deadlines.
              </li>
              <li>
                <strong>Submit Work:</strong> Reaching 100% progress isn&apos;t enough—submit your
                Assignment in Classroom and Project on Laptop/Library PC!
              </li>
              <li>
                <strong>Pace Yourself:</strong> Sleep, meals, and breaks keep your productivity
                efficiency high.
              </li>
            </ul>
            <button
              type="button"
              onClick={() => setPanel('main')}
              className="pixel-btn w-full py-2 bg-amber-500 text-slate-950 font-bold cursor-pointer"
            >
              Back
            </button>
          </div>
        )}

        {panel === 'credits' && (
          <div className="space-y-3 text-xs text-slate-300">
            <h2 className="text-sm font-bold text-amber-400">Credits & Attribution</h2>
            <p>
              Built for <strong>LARPATHON 2026</strong> using React, TypeScript, Phaser 3, Zustand,
              Zod, and Tailwind CSS.
            </p>
            <p className="text-slate-400">
              All pixel-art sprites, Kerala-inspired campus tilesets, character portraits, and
              synthesized audio cues are original local assets generated at build time (see{' '}
              <code>ASSET_CREDITS.md</code>).
            </p>
            <button
              type="button"
              onClick={() => setPanel('main')}
              className="pixel-btn w-full py-2 bg-amber-500 text-slate-950 font-bold cursor-pointer"
            >
              Back
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
