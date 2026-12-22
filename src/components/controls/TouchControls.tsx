import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Bell, CheckSquare, Pause, Smartphone } from 'lucide-react';
import {
  queueVirtualInteract,
  setVirtualJoystick,
  virtualInput,
} from '../../game/input/virtualInput';
import { useGameStore } from '../../store/gameStore';

interface TouchControlsProps {
  onOpenPhone?: () => void;
  onOpenTasks?: () => void;
  onTogglePause?: () => void;
}

export function TouchControls({ onOpenPhone, onOpenTasks, onTogglePause }: TouchControlsProps) {
  const touchEnabled = useGameStore((s) => s.touchControlsEnabled);
  const inputBlocked = useGameStore((s) => s.inputBlocked);
  const interactPrompt = useGameStore((s) => s.interactPrompt);
  const padRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [sprintActive, setSprintActive] = useState(false);

  if (!touchEnabled || inputBlocked) return null;

  const updateStick = (e: ReactPointerEvent<HTMLDivElement>) => {
    const pad = padRef.current;
    if (!pad) return;
    const rect = pad.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.36;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const angle = Math.atan2(dy, dx);
    const ox = dist > 2 ? Math.cos(angle) * clamped : 0;
    const oy = dist > 2 ? Math.sin(angle) * clamped : 0;
    setKnobOffset({ x: ox, y: oy });
    setVirtualJoystick(ox / maxR, oy / maxR);
  };

  const resetStick = () => {
    setKnobOffset({ x: 0, y: 0 });
    setVirtualJoystick(0, 0);
  };

  return (
    <div
      className="pointer-events-none fixed inset-0 z-30 flex items-end justify-between p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
      aria-label="Mobile touch controls"
    >
      {/* Virtual Joystick */}
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0 || e.pressure > 0) updateStick(e);
        }}
        onPointerUp={resetStick}
        onPointerCancel={resetStick}
        className="pointer-events-auto relative w-28 h-28 rounded-full bg-slate-900/65 border-2 border-slate-500/70 touch-none flex items-center justify-center"
      >
        <div
          style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
          className="w-11 h-11 rounded-full bg-amber-400/85 border-2 border-slate-900 shadow-md"
        />
      </div>

      {/* Right Action Cluster */}
      <div className="pointer-events-auto flex flex-col items-end gap-2">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => onOpenPhone?.()}
            className="pixel-btn px-3 py-2 bg-slate-800/90 text-sky-300 text-xs flex items-center gap-1"
            aria-label="Open phone"
          >
            <Smartphone className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenTasks?.()}
            className="pixel-btn px-3 py-2 bg-slate-800/90 text-emerald-300 text-xs flex items-center gap-1"
            aria-label="Open tasks"
          >
            <CheckSquare className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onTogglePause?.()}
            className="pixel-btn px-3 py-2 bg-slate-800/90 text-slate-200 text-xs flex items-center gap-1"
            aria-label="Pause game"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onPointerDown={() => {
              virtualInput.sprint = true;
              setSprintActive(true);
            }}
            onPointerUp={() => {
              virtualInput.sprint = false;
              setSprintActive(false);
            }}
            onPointerCancel={() => {
              virtualInput.sprint = false;
              setSprintActive(false);
            }}
            className={`pixel-btn px-3 py-3 text-xs font-bold ${
              sprintActive ? 'bg-amber-500 text-slate-950' : 'bg-slate-800/90 text-slate-200'
            }`}
          >
            RUN
          </button>
          <button
            type="button"
            onClick={() => queueVirtualInteract()}
            className={`pixel-btn px-4 py-3 text-xs font-bold flex items-center gap-1 ${
              interactPrompt
                ? 'bg-amber-500 text-slate-950 animate-pulse'
                : 'bg-slate-800/90 text-slate-200'
            }`}
            aria-label="Interact"
          >
            <Bell className="w-4 h-4" />
            USE
          </button>
        </div>
      </div>
    </div>
  );
}
