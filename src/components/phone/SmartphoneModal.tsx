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
  Users,
  X,
} from 'lucide-react';
import { audioManager } from '../../game/systems/AudioSystem';
import { deriveGameTime, formatDurationRemaining } from '../../game/systems/TimeSystem';
import { useGameStore } from '../../store/gameStore';

type PhoneTab = 'messages' | 'calendar' | 'team' | 'focus';
type BacklightMode = 'mint' | 'amber' | 'ice';
const TAB_ORDER: PhoneTab[] = ['messages', 'calendar', 'team', 'focus'];
const BACKLIGHTS: BacklightMode[] = ['mint', 'amber', 'ice'];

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
  const [backlightIdx, setBacklightIdx] = useState(0);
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
  const hasCritical = notifications.some((n) => n.critical);

  const backlight = BACKLIGHTS[backlightIdx] ?? 'mint';
  const lcdTheme =
    backlight === 'amber'
      ? {
          screen: 'bg-[#f2ca6b] text-[#211604] border-[#5c4312]',
          muted: 'text-[#5c4312]',
          card: 'bg-[#dfa944]/45 border-[#7a5818]',
          activeTab: 'bg-[#211604] text-[#f2ca6b] border-[#211604]',
        }
      : backlight === 'ice'
        ? {
            screen: 'bg-[#b5e4f7] text-[#091e2c] border-[#1f4860]',
            muted: 'text-[#1f4860]',
            card: 'bg-[#86cbe6]/45 border-[#2b6280]',
            activeTab: 'bg-[#091e2c] text-[#b5e4f7] border-[#091e2c]',
          }
        : {
            screen: 'bg-[#b1d489] text-[#11220c] border-[#293d1d]',
            muted: 'text-[#294a1f]',
            card: 'bg-[#95ba6d]/55 border-[#385929]',
            activeTab: 'bg-[#11220c] text-[#d9f99d] border-[#11220c]',
          };

  const handleDigitPress = (key: string) => {
    playKeypadBeep();
    setLastKeyHint(key);
    if (key === '1') setTab('messages');
    else if (key === '2') setTab('calendar');
    else if (key === '3') setTab('team');
    else if (key === '4') setTab('focus');
    else if (key === '0') toggleFocusMode();
    else if (key === '*') setBacklightIdx((i) => (i + 1) % BACKLIGHTS.length);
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

  const batteryBars = Math.max(1, Math.min(4, Math.ceil(energy / 25)));

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-2 sm:p-3 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Smartphone"
    >
      {/* Classic Candybar Keypad Phone Body (Nokia 3310-inspired) */}
      <div className="relative my-auto max-h-[96vh] overflow-y-auto w-full max-w-[336px] rounded-[34px] border-4 border-[#475569] bg-gradient-to-b from-[#303c56] via-[#1f293d] to-[#131a29] p-3.5 sm:p-4 shadow-[inset_0_2px_0_rgba(255,255,255,0.18),0_14px_0_#070b12,0_22px_45px_rgba(0,0,0,0.8)]">
        {/* Top Earpiece Grille & Status LED */}
        <div className="flex items-center justify-between px-2 mb-2">
          <div className="flex items-center gap-1.5">
            <span
              className={`w-2 h-2 rounded-full border border-black/50 ${
                hasCritical ? 'bg-amber-400 animate-pulse' : 'bg-emerald-400'
              }`}
              title="Message LED"
            />
            <span className="text-[10px] font-bold tracking-[0.22em] text-slate-300">
              DEADLINE 3310
            </span>
          </div>

          <div className="flex items-center gap-1" aria-hidden="true">
            <span className="w-1 h-1 rounded-full bg-slate-950" />
            <span className="w-8 h-1.5 rounded-full bg-slate-950 border border-slate-700" />
            <span className="w-1 h-1 rounded-full bg-slate-950" />
          </div>

          <button
            type="button"
            onClick={() => {
              playKeypadBeep();
              closePhone();
            }}
            className="rounded-full p-1 bg-slate-800/90 border border-slate-600 text-slate-300 hover:text-white cursor-pointer"
            aria-label="Close phone"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Classic Chrome/Silver Faceplate Rim around LCD */}
        <div className="rounded-2xl bg-gradient-to-b from-[#cbd5e1] via-[#94a3b8] to-[#64748b] p-[3px] shadow-md">
          <div className="rounded-[13px] bg-[#0d131f] p-2">
            {/* Recessed Dot-Matrix LCD Display */}
            <div
              className={`relative rounded-md border-2 p-2.5 transition-colors duration-150 overflow-hidden ${lcdTheme.screen}`}
            >
              {/* Subtle pixel scanline overlay */}
              <div
                className="pointer-events-none absolute inset-0 opacity-10"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(0deg, #000 0px, #000 1px, transparent 1px, transparent 3px)',
                }}
              />

              {/* LCD Top Bar: Pixel Signal Ladder • Clock • Pixel Battery */}
              <div className="relative flex items-center justify-between text-[10px] font-bold border-b border-current/30 pb-1 mb-1.5">
                <div className="flex items-end gap-[2px]" title="Signal">
                  <span className="w-[3px] h-1.5 bg-current" />
                  <span className="w-[3px] h-2 bg-current" />
                  <span className="w-[3px] h-2.5 bg-current" />
                  <span className="w-[3px] h-3 bg-current" />
                  {focusModeEnabled && (
                    <span className={`ml-1 px-1 text-[9px] ${lcdTheme.activeTab}`}>FOCUS ON</span>
                  )}
                </div>

                <span>{clock.formattedTime}</span>

                <div className="flex items-center gap-1" title={`Energy ${energy}%`}>
                  <span className="text-[9px]">{energy}%</span>
                  <div className="flex items-center">
                    <div className="flex gap-[1px] border border-current p-[1px]">
                      {[1, 2, 3, 4].map((b) => (
                        <span
                          key={b}
                          className={`w-[3px] h-2 ${
                            b <= batteryBars ? 'bg-current' : 'bg-current/20'
                          }`}
                        />
                      ))}
                    </div>
                    <span className="w-[2px] h-1.5 bg-current" />
                  </div>
                </div>
              </div>

              {/* LCD Navigation Tabs */}
              <div className="relative grid grid-cols-4 gap-1 text-[10px] mb-2">
                <button
                  type="button"
                  onClick={() => selectTab('messages')}
                  className={`py-1 px-1 border font-bold flex items-center justify-center gap-0.5 cursor-pointer ${
                    tab === 'messages' ? lcdTheme.activeTab : `border-current/40 ${lcdTheme.muted}`
                  }`}
                >
                  <MessageSquare className="w-2.5 h-2.5 shrink-0" />
                  <span>Alerts</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectTab('calendar')}
                  className={`py-1 px-1 border font-bold flex items-center justify-center gap-0.5 cursor-pointer ${
                    tab === 'calendar' ? lcdTheme.activeTab : `border-current/40 ${lcdTheme.muted}`
                  }`}
                >
                  <Calendar className="w-2.5 h-2.5 shrink-0" />
                  <span>Sched</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectTab('team')}
                  className={`py-1 px-1 border font-bold flex items-center justify-center gap-0.5 cursor-pointer ${
                    tab === 'team' ? lcdTheme.activeTab : `border-current/40 ${lcdTheme.muted}`
                  }`}
                >
                  <Users className="w-2.5 h-2.5 shrink-0" />
                  <span>Team</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectTab('focus')}
                  className={`py-1 px-1 border font-bold flex items-center justify-center gap-0.5 cursor-pointer ${
                    tab === 'focus' ? lcdTheme.activeTab : `border-current/40 ${lcdTheme.muted}`
                  }`}
                >
                  <Shield className="w-2.5 h-2.5 shrink-0" />
                  <span>Focus</span>
                </button>
              </div>

              {/* LCD Scrollable Viewport */}
              <div className="relative h-[122px] sm:h-[172px] overflow-y-auto space-y-1.5 pr-1 text-[11px] leading-snug">
                {tab === 'messages' && (
                  <>
                    {visibleNotifs.length === 0 ? (
                      <p className={`py-10 text-center font-bold ${lcdTheme.muted}`}>
                        {focusModeEnabled ? 'DND ACTIVE — NON-CRITICAL MUTED' : 'INBOX EMPTY'}
                      </p>
                    ) : (
                      visibleNotifs.map((n) => (
                        <div key={n.id} className={`border p-1.5 ${lcdTheme.card}`}>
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
                        <div key={t.id} className={`border p-1.5 ${lcdTheme.card}`}>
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
                  <div className={`border p-2 space-y-2 ${lcdTheme.card}`}>
                    <div className="flex items-center justify-between font-bold">
                      <span>Arjun (Teammate)</span>
                      <span>Rapport {relationships.arjun ?? 60}/100</span>
                    </div>
                    <p className="text-[10px]">
                      Call Arjun to take a module (15m now, delivers +18% project progress after
                      90m).
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        playKeypadBeep();
                        delegateProjectWork();
                      }}
                      className={`w-full py-1.5 px-2 font-bold text-[11px] border cursor-pointer ${lcdTheme.activeTab}`}
                    >
                      Delegate Project Module (15m, Stress -8)
                    </button>
                  </div>
                )}

                {tab === 'focus' && (
                  <div className="space-y-2">
                    <div className={`border p-2 space-y-1.5 ${lcdTheme.card}`}>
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
                        className={`w-full py-1 px-2 font-bold text-[11px] cursor-pointer ${lcdTheme.activeTab}`}
                      >
                        {focusModeEnabled ? 'Disable Focus Mode' : 'Enable Focus Mode'}
                      </button>
                    </div>

                    <div className={`border p-2 space-y-1 ${lcdTheme.card}`}>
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
              <div className="relative flex justify-between text-[9px] font-bold border-t border-current/30 pt-1 mt-1.5">
                <span>[1-4] MENU</span>
                <span>{lastKeyHint ? `KEY:${lastKeyHint}` : '[*] LIGHT'}</span>
                <span>[ESC] EXIT</span>
              </div>
            </div>
          </div>
        </div>

        {/* Sculpted Nokia-Style Navi & Call Cluster */}
        <div className="grid grid-cols-3 items-center gap-2 my-3 px-1">
          <button
            type="button"
            onClick={() => selectTab('team')}
            title="Call Teammate (Team Tab)"
            className="h-9 rounded-l-2xl rounded-r-md bg-gradient-to-b from-emerald-500 to-emerald-700 hover:from-emerald-400 hover:to-emerald-600 border-2 border-emerald-950 shadow-[0_3px_0_#052e16] active:translate-y-0.5 flex items-center justify-center text-white cursor-pointer"
            aria-label="Call teammate"
          >
            <Phone className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-center">
            <button
              type="button"
              onClick={() => stepTab(-1)}
              className="w-9 h-9 rounded-l-xl bg-gradient-to-b from-slate-500 to-slate-700 hover:from-slate-400 hover:to-slate-600 border-2 border-slate-900 shadow-[0_3px_0_#090d16] active:translate-y-0.5 flex items-center justify-center text-white cursor-pointer"
              aria-label="Previous tab"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => stepTab(1)}
              className="w-9 h-9 rounded-r-xl bg-gradient-to-b from-slate-500 to-slate-700 hover:from-slate-400 hover:to-slate-600 border-2 border-slate-900 shadow-[0_3px_0_#090d16] active:translate-y-0.5 flex items-center justify-center text-white cursor-pointer"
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
            className="h-9 rounded-r-2xl rounded-l-md bg-gradient-to-b from-rose-500 to-rose-700 hover:from-rose-400 hover:to-rose-600 border-2 border-rose-950 shadow-[0_3px_0_#4c0519] active:translate-y-0.5 flex items-center justify-center text-white cursor-pointer"
            aria-label="Hang up phone"
          >
            <PhoneOff className="w-4 h-4" />
          </button>
        </div>

        {/* 3x4 Tactile Sculpted Candybar Keypad */}
        <div className="grid grid-cols-3 gap-1.5">
          {keypadButtons.map((btn, idx) => {
            const col = idx % 3;
            const curveClass =
              col === 0
                ? 'rounded-l-xl rounded-r-md'
                : col === 2
                  ? 'rounded-r-xl rounded-l-md'
                  : 'rounded-md';
            return (
              <button
                key={btn.key}
                type="button"
                onClick={() => handleDigitPress(btn.key)}
                className={`h-9 ${curveClass} bg-gradient-to-b from-[#475569] to-[#334155] hover:from-[#64748b] hover:to-[#475569] border-2 border-[#0f172a] shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_3px_0_#090d16] active:translate-y-0.5 flex items-baseline justify-center gap-1.5 px-2 cursor-pointer`}
              >
                <span className="text-sm font-bold text-white">{btn.key}</span>
                <span className="text-[8px] font-bold text-slate-300 tracking-tight">
                  {btn.sub}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
