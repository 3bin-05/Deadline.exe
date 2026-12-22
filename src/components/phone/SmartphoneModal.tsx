import { useEffect, useState } from 'react';
import {
  Bell,
  Calendar,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Phone,
  PhoneOff,
  Shield,
  Signal,
  Users,
  X,
} from 'lucide-react';
import { audioManager } from '../../game/systems/AudioSystem';
import { deriveGameTime, formatDurationRemaining } from '../../game/systems/TimeSystem';
import { useGameStore } from '../../store/gameStore';

type PhoneTab = 'messages' | 'calendar' | 'team' | 'focus';
const TAB_ORDER: PhoneTab[] = ['messages', 'calendar', 'team', 'focus'];

export function SmartphoneModal() {
  const open = useGameStore((s) => s.phoneOpen);
  const closePhone = useGameStore((s) => s.closePhone);
  const notifications = useGameStore((s) => s.phoneNotifications);
  const tasks = useGameStore((s) => s.tasks);
  const totalMinutes = useGameStore((s) => s.totalMinutes);
  const energy = useGameStore((s) => s.resources.energy);
  const focusModeEnabled = useGameStore((s) => s.focusModeEnabled);
  const toggleFocusMode = useGameStore((s) => s.toggleFocusMode);
  const delegateProjectWork = useGameStore((s) => s.delegateProjectWork);
  const runActivity = useGameStore((s) => s.runActivity);
  const relationships = useGameStore((s) => s.relationships);

  const [tab, setTab] = useState<PhoneTab>('messages');
  const [amberBacklight, setAmberBacklight] = useState(false);
  const [lastKeyHint, setLastKeyHint] = useState<string | null>(null);

  const playKeypadBeep = () => {
    audioManager.playSfx('sfx_interact', 0.25);
  };

  const selectTab = (next: PhoneTab) => {
    playKeypadBeep();
    setTab(next);
  };

  const stepTab = (dir: -1 | 1) => {
    const idx = TAB_ORDER.indexOf(tab);
    const nextIdx = (idx + dir + TAB_ORDER.length) % TAB_ORDER.length;
    selectTab(TAB_ORDER[nextIdx]!);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === '1') selectTab('messages');
      else if (e.key === '2') selectTab('calendar');
      else if (e.key === '3') selectTab('team');
      else if (e.key === '4') selectTab('focus');
      else if (e.key === '0') {
        playKeypadBeep();
        toggleFocusMode();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepTab(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepTab(1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, tab]);

  if (!open) return null;

  const visibleNotifs = focusModeEnabled ? notifications.filter((n) => n.critical) : notifications;
  const clock = deriveGameTime(totalMinutes);

  const lcdScreenStyle = amberBacklight
    ? 'bg-[#e6c47a] text-[#1f1606] border-[#523c14]'
    : 'bg-[#a9cb84] text-[#11210c] border-[#26381c]';
  const lcdMuted = amberBacklight ? 'text-[#523c14]' : 'text-[#2b4a20]';
  const lcdCard = amberBacklight
    ? 'bg-[#d4af63]/80 border-[#6e501a]'
    : 'bg-[#94b86e]/80 border-[#365428]';

  const handleDigitPress = (key: string) => {
    playKeypadBeep();
    setLastKeyHint(key);
    if (key === '1') setTab('messages');
    else if (key === '2') setTab('calendar');
    else if (key === '3') setTab('team');
    else if (key === '4') setTab('focus');
    else if (key === '0') toggleFocusMode();
    else if (key === '*') setAmberBacklight((b) => !b);
    else if (key === '#') stepTab(1);
  };

  const keypadButtons = [
    { key: '1', sub: 'ALRT' },
    { key: '2', sub: 'SCHD' },
    { key: '3', sub: 'TEAM' },
    { key: '4', sub: 'FOCS' },
    { key: '5', sub: 'JKL' },
    { key: '6', sub: 'MNO' },
    { key: '7', sub: 'PQRS' },
    { key: '8', sub: 'TUV' },
    { key: '9', sub: 'WXYZ' },
    { key: '*', sub: 'LGHT' },
    { key: '0', sub: 'DND' },
    { key: '#', sub: 'NEXT' },
  ];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2 sm:p-3 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Smartphone"
    >
      {/* Classic Candybar Keypad Phone Body */}
      <div className="relative my-auto max-h-[95vh] overflow-y-auto w-full max-w-[330px] rounded-[28px] border-4 border-slate-600 bg-gradient-to-b from-[#2c3548] via-[#1f2636] to-[#161c29] p-3 sm:p-4 shadow-[0_14px_0_#090d16,0_20px_35px_rgba(0,0,0,0.75)]">
        {/* Earpiece & Brand Header */}
        <div className="flex flex-col items-center mb-2.5">
          <div className="w-16 h-1.5 rounded-full bg-slate-900 border border-slate-700 mb-1.5" />
          <div className="w-full flex items-center justify-between px-1">
            <span className="text-[10px] font-bold tracking-[0.2em] text-slate-300">
              DEADLINE 3310
            </span>
            <button
              type="button"
              onClick={() => {
                playKeypadBeep();
                closePhone();
              }}
              className="rounded px-1.5 py-0.5 bg-slate-800 border border-slate-600 text-slate-300 hover:text-white cursor-pointer"
              aria-label="Close phone"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Recessed LCD Bezel */}
        <div className="rounded-xl bg-[#0e131d] p-2 border-2 border-slate-700 shadow-inner">
          <div
            className={`rounded-md border-2 p-2.5 transition-colors duration-150 ${lcdScreenStyle}`}
          >
            {/* LCD Status Bar */}
            <div className="flex items-center justify-between text-[10px] font-bold border-b border-current/30 pb-1 mb-1.5">
              <span className="flex items-center gap-1">
                <Signal className="w-3 h-3" />
                {focusModeEnabled ? (
                  <span className="px-1 bg-black/80 text-[#d9f99d]">FOCUS ON</span>
                ) : (
                  <span>CAMPUS-4G</span>
                )}
              </span>
              <span>{clock.formattedTime}</span>
              <span>BAT {energy}%</span>
            </div>

            {/* LCD Navigation Tabs (1-4) */}
            <div className="grid grid-cols-4 gap-1 text-[10px] mb-2">
              <button
                type="button"
                onClick={() => selectTab('messages')}
                className={`py-1 px-1 border font-bold flex items-center justify-center gap-0.5 cursor-pointer ${
                  tab === 'messages'
                    ? 'bg-[#11210c] text-[#d9f99d] border-[#11210c]'
                    : `border-current/40 ${lcdMuted}`
                }`}
              >
                <MessageSquare className="w-2.5 h-2.5 shrink-0" />
                <span>Alerts</span>
              </button>
              <button
                type="button"
                onClick={() => selectTab('calendar')}
                className={`py-1 px-1 border font-bold flex items-center justify-center gap-0.5 cursor-pointer ${
                  tab === 'calendar'
                    ? 'bg-[#11210c] text-[#d9f99d] border-[#11210c]'
                    : `border-current/40 ${lcdMuted}`
                }`}
              >
                <Calendar className="w-2.5 h-2.5 shrink-0" />
                <span>Sched</span>
              </button>
              <button
                type="button"
                onClick={() => selectTab('team')}
                className={`py-1 px-1 border font-bold flex items-center justify-center gap-0.5 cursor-pointer ${
                  tab === 'team'
                    ? 'bg-[#11210c] text-[#d9f99d] border-[#11210c]'
                    : `border-current/40 ${lcdMuted}`
                }`}
              >
                <Users className="w-2.5 h-2.5 shrink-0" />
                <span>Team</span>
              </button>
              <button
                type="button"
                onClick={() => selectTab('focus')}
                className={`py-1 px-1 border font-bold flex items-center justify-center gap-0.5 cursor-pointer ${
                  tab === 'focus'
                    ? 'bg-[#11210c] text-[#d9f99d] border-[#11210c]'
                    : `border-current/40 ${lcdMuted}`
                }`}
              >
                <Shield className="w-2.5 h-2.5 shrink-0" />
                <span>Focus</span>
              </button>
            </div>

            {/* LCD Scrollable Viewport */}
            <div className="h-[116px] sm:h-[176px] overflow-y-auto space-y-1.5 pr-1 text-[11px] leading-snug">
              {tab === 'messages' && (
                <>
                  {visibleNotifs.length === 0 ? (
                    <p className={`py-10 text-center font-bold ${lcdMuted}`}>
                      {focusModeEnabled ? 'DND ACTIVE — NON-CRITICAL MUTED' : 'INBOX EMPTY'}
                    </p>
                  ) : (
                    visibleNotifs.map((n) => (
                      <div key={n.id} className={`border p-1.5 ${lcdCard}`}>
                        <div className="flex justify-between text-[9px] font-bold opacity-85 mb-0.5">
                          <span>{n.critical ? `! ${n.sender}` : n.sender}</span>
                          <span>
                            D{deriveGameTime(n.timestamp).day}{' '}
                            {deriveGameTime(n.timestamp).formattedTime}
                          </span>
                        </div>
                        <p className="font-medium">{n.text}</p>
                      </div>
                    ))
                  )}
                </>
              )}

              {tab === 'calendar' && (
                <div className="space-y-1.5">
                  {tasks.map((t) => {
                    const due = deriveGameTime(t.deadlineMinutes);
                    return (
                      <div key={t.id} className={`border p-1.5 ${lcdCard}`}>
                        <div className="flex justify-between font-bold">
                          <span className="truncate pr-1">{t.name}</span>
                          <span>{t.currentProgress}%</span>
                        </div>
                        <div className="text-[10px] opacity-85 mt-0.5">
                          Due D{due.day} {due.formattedTime} •{' '}
                          {formatDurationRemaining(t.deadlineMinutes - totalMinutes)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {tab === 'team' && (
                <div className={`border p-2 space-y-2 ${lcdCard}`}>
                  <div className="flex items-center justify-between font-bold">
                    <span>Arjun (Teammate)</span>
                    <span>Rapport {relationships.arjun ?? 60}/100</span>
                  </div>
                  <p className="text-[10px]">
                    Call Arjun to take a module (15m now, delivers +18% project progress after 90m).
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      playKeypadBeep();
                      delegateProjectWork();
                    }}
                    className="w-full py-1.5 px-2 bg-[#11210c] text-[#d9f99d] font-bold text-[11px] border border-[#11210c] cursor-pointer"
                  >
                    Delegate Project Module (15m, Stress -8)
                  </button>
                </div>
              )}

              {tab === 'focus' && (
                <div className="space-y-2">
                  <div className={`border p-2 space-y-1.5 ${lcdCard}`}>
                    <div className="flex items-center justify-between font-bold">
                      <span className="flex items-center gap-1">
                        <Bell className="w-3 h-3" />
                        Do Not Disturb
                      </span>
                      <span>{focusModeEnabled ? 'ON' : 'OFF'}</span>
                    </div>
                    <p className="text-[10px]">
                      Mutes distracting group chats while keeping critical deadline alerts.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        playKeypadBeep();
                        toggleFocusMode();
                      }}
                      className="w-full py-1 px-2 bg-[#11210c] text-[#d9f99d] font-bold text-[11px] cursor-pointer"
                    >
                      {focusModeEnabled ? 'Disable Focus Mode' : 'Enable Focus Mode'}
                    </button>
                  </div>

                  <div className={`border p-2 space-y-1 ${lcdCard}`}>
                    <div className="font-bold">Campus Feed (30m)</div>
                    <p className="text-[10px]">Stress -4, Focus -15, 0 progress.</p>
                    <button
                      type="button"
                      onClick={() => {
                        playKeypadBeep();
                        closePhone();
                        runActivity('scroll_social');
                      }}
                      className="w-full py-1 px-2 border border-current font-bold text-[10px] hover:bg-black/10 cursor-pointer"
                    >
                      Scroll Social Media (30m)
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* LCD Bottom Soft-Key Bar */}
            <div className="flex justify-between text-[9px] font-bold border-t border-current/30 pt-1 mt-1.5">
              <span>[1-4] TAB</span>
              <span>{lastKeyHint ? `KEY:${lastKeyHint}` : '[*] LIGHT'}</span>
              <span>[ESC] EXIT</span>
            </div>
          </div>
        </div>

        {/* Classic Navigation Cluster: Green Call • D-Pad • Red End */}
        <div className="grid grid-cols-3 items-center gap-2 my-3 px-1">
          <button
            type="button"
            onClick={() => selectTab('team')}
            title="Call Teammate (Team Tab)"
            className="h-9 rounded-lg bg-emerald-700 hover:bg-emerald-600 border-2 border-emerald-950 shadow-[0_3px_0_#052e16] active:translate-y-0.5 flex items-center justify-center text-white cursor-pointer"
            aria-label="Call teammate"
          >
            <Phone className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-center gap-1">
            <button
              type="button"
              onClick={() => stepTab(-1)}
              className="w-8 h-9 rounded-l-lg bg-slate-700 hover:bg-slate-600 border-2 border-slate-900 shadow-[0_3px_0_#090d16] active:translate-y-0.5 flex items-center justify-center text-slate-100 cursor-pointer"
              aria-label="Previous tab"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => stepTab(1)}
              className="w-8 h-9 rounded-r-lg bg-slate-700 hover:bg-slate-600 border-2 border-slate-900 shadow-[0_3px_0_#090d16] active:translate-y-0.5 flex items-center justify-center text-slate-100 cursor-pointer"
              aria-label="Next tab"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playKeypadBeep();
              closePhone();
            }}
            title="Hang Up / Close Phone"
            className="h-9 rounded-lg bg-rose-700 hover:bg-rose-600 border-2 border-rose-950 shadow-[0_3px_0_#4c0519] active:translate-y-0.5 flex items-center justify-center text-white cursor-pointer"
            aria-label="Hang up phone"
          >
            <PhoneOff className="w-4 h-4" />
          </button>
        </div>

        {/* 3x4 Tactile Numeric Keypad */}
        <div className="grid grid-cols-3 gap-1.5">
          {keypadButtons.map((btn) => (
            <button
              key={btn.key}
              type="button"
              onClick={() => handleDigitPress(btn.key)}
              className="h-9 rounded-lg bg-slate-700/95 hover:bg-slate-600 border-2 border-slate-900 shadow-[0_3px_0_#090d16] active:translate-y-0.5 flex items-baseline justify-center gap-1.5 px-2 cursor-pointer"
            >
              <span className="text-sm font-bold text-slate-100">{btn.key}</span>
              <span className="text-[8px] font-bold text-slate-400 tracking-tight">{btn.sub}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
