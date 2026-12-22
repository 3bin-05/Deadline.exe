import {
  AlertTriangle,
  BatteryCharging,
  Brain,
  CheckSquare,
  Clock,
  Flame,
  IndianRupee,
  MapPin,
  Pause,
  Smartphone,
  Utensils,
} from 'lucide-react';
import { getNextUpcomingTask } from '../../game/systems/TaskSystem';
import { deriveGameTime, formatDurationRemaining } from '../../game/systems/TimeSystem';
import { calculateProductivity } from '../../simulation/productivity';
import { useGameStore } from '../../store/gameStore';

interface StatBarProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  barColor: string;
  highContrast: boolean;
}

function StatBar({ label, value, icon, barColor, highContrast }: StatBarProps) {
  return (
    <div className="flex items-center gap-1.5 min-w-[96px]">
      <span className="text-slate-300 shrink-0" aria-hidden="true">
        {icon}
      </span>
      <div className="flex-1">
        <div className="flex justify-between text-[10px] leading-none mb-0.5">
          <span className={highContrast ? 'text-white font-bold' : 'text-slate-300'}>{label}</span>
          <span className="text-slate-100 font-bold">{value}%</span>
        </div>
        <div className="h-2 w-full bg-slate-900 border border-slate-600 overflow-hidden">
          <div className={`h-full ${barColor}`} style={{ width: `${value}%` }} />
        </div>
      </div>
    </div>
  );
}

const SCENE_LABELS: Record<string, string> = {
  bedroom: 'BEDROOM',
  campus: 'CAMPUS',
  classroom: 'CLASSROOM',
  library: 'LIBRARY',
  cafeteria: 'CAFETERIA',
};

export function GameplayHud() {
  const screen = useGameStore((s) => s.screen);
  const totalMinutes = useGameStore((s) => s.totalMinutes);
  const currentScene = useGameStore((s) => s.currentScene);
  const tasks = useGameStore((s) => s.tasks);
  const energy = useGameStore((s) => s.resources.energy);
  const focus = useGameStore((s) => s.resources.focus);
  const stress = useGameStore((s) => s.resources.stress);
  const hunger = useGameStore((s) => s.resources.hunger);
  const money = useGameStore((s) => s.resources.money);
  const highContrast = useGameStore((s) => s.accessibility.highContrastHud);
  const touchEnabled = useGameStore((s) => s.touchControlsEnabled);
  const setTouchEnabled = useGameStore((s) => s.setTouchControlsEnabled);
  const togglePause = useGameStore((s) => s.togglePause);
  const toggleJournal = useGameStore((s) => s.toggleJournal);
  const togglePhone = useGameStore((s) => s.togglePhone);

  if (screen === 'menu' || screen === 'ended') return null;

  const clock = deriveGameTime(totalMinutes);
  const { efficiency } = calculateProductivity({ energy, focus, stress, hunger });
  const efficiencyPct = Math.round(efficiency * 100);
  const nextTask = getNextUpcomingTask(tasks, totalMinutes);
  const remText = nextTask
    ? formatDurationRemaining(nextTask.deadlineMinutes - totalMinutes)
    : 'All Clear';

  return (
    <header className="pointer-events-none fixed top-2 left-2 right-2 z-20 flex flex-wrap items-start justify-between gap-2">
      {/* Left: Time, Day, Location & Next Deadline */}
      <div className="pointer-events-auto flex flex-col gap-1.5">
        <div
          className={`pixel-panel px-3 py-1.5 flex items-center gap-3 text-xs ${
            highContrast ? 'bg-black border-white' : ''
          }`}
        >
          <div className="flex items-center gap-1.5 text-amber-300 font-bold">
            <Clock className="w-3.5 h-3.5" aria-hidden="true" />
            <span data-testid="hud-day">
              DAY {clock.day} ({clock.weekday})
            </span>
            <span className="text-slate-400">•</span>
            <span data-testid="hud-time" className="text-slate-100">
              {clock.formattedTime}
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-1 text-sky-300 font-bold">
            <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{SCENE_LABELS[currentScene] ?? currentScene.toUpperCase()}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleJournal}
          data-testid="hud-next-deadline"
          className="pixel-panel px-2.5 py-1 text-[11px] flex items-center gap-2 text-left hover:border-amber-400 cursor-pointer"
        >
          <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span className="text-slate-300">
            {nextTask ? (
              <>
                <strong className="text-amber-300">{nextTask.name}</strong> (
                {nextTask.currentProgress}
                %) • Due in <strong className="text-rose-300">{remText}</strong>
              </>
            ) : (
              <strong className="text-emerald-300">All tasks settled!</strong>
            )}
          </span>
        </button>
      </div>

      {/* Center: Resources */}
      <div
        className={`pointer-events-auto pixel-panel px-3 py-1.5 flex flex-wrap items-center gap-2.5 ${
          highContrast ? 'bg-black border-white' : ''
        }`}
      >
        <StatBar
          label="NRG"
          value={energy}
          icon={<BatteryCharging className="w-3.5 h-3.5 text-emerald-400" />}
          barColor="bg-emerald-500"
          highContrast={highContrast}
        />
        <StatBar
          label="FOC"
          value={focus}
          icon={<Brain className="w-3.5 h-3.5 text-sky-400" />}
          barColor="bg-sky-400"
          highContrast={highContrast}
        />
        <StatBar
          label="STR"
          value={stress}
          icon={<Flame className="w-3.5 h-3.5 text-rose-400" />}
          barColor="bg-rose-500"
          highContrast={highContrast}
        />
        <StatBar
          label="HNG"
          value={hunger}
          icon={<Utensils className="w-3.5 h-3.5 text-amber-400" />}
          barColor="bg-amber-500"
          highContrast={highContrast}
        />
        <div className="flex items-center gap-2 text-xs pl-1 border-l border-slate-600">
          <span data-testid="hud-money" className="flex items-center text-emerald-300 font-bold">
            <IndianRupee className="w-3 h-3" aria-hidden="true" />
            {money}
          </span>
          <span
            data-testid="hud-efficiency"
            title="Current work productivity efficiency"
            className="text-[10px] px-1.5 py-0.5 bg-slate-800 border border-slate-600 text-sky-300 font-bold"
          >
            EFF {efficiencyPct}%
          </span>
        </div>
      </div>

      {/* Right: Quick Controls */}
      <div className="pointer-events-auto flex items-center gap-1.5">
        <button
          type="button"
          onClick={togglePhone}
          className="pixel-btn px-2.5 py-1.5 bg-slate-800/95 text-xs text-sky-300 flex items-center gap-1 cursor-pointer"
          aria-label="Open Phone"
        >
          <Smartphone className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Phone (F)</span>
        </button>
        <button
          type="button"
          onClick={toggleJournal}
          className="pixel-btn px-2.5 py-1.5 bg-slate-800/95 text-xs text-emerald-300 flex items-center gap-1 cursor-pointer"
          aria-label="Open Task Journal"
        >
          <CheckSquare className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Tasks (Tab)</span>
        </button>
        <button
          type="button"
          onClick={() => setTouchEnabled(!touchEnabled)}
          className="pixel-btn px-2.5 py-1.5 bg-slate-800/95 text-[11px] text-slate-200 cursor-pointer"
        >
          {touchEnabled ? 'Touch: ON' : 'Touch: OFF'}
        </button>
        <button
          type="button"
          onClick={togglePause}
          className="pixel-btn px-2.5 py-1.5 bg-slate-800/95 text-xs text-slate-100 flex items-center gap-1 cursor-pointer"
          aria-label="Pause Game"
        >
          <Pause className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Esc</span>
        </button>
      </div>
    </header>
  );
}
