import { useState } from 'react';
import { Bell, Calendar, MessageSquare, Shield, Smartphone, Users, X } from 'lucide-react';
import { deriveGameTime, formatDurationRemaining } from '../../game/systems/TimeSystem';
import { useGameStore } from '../../store/gameStore';

type PhoneTab = 'messages' | 'calendar' | 'team' | 'focus';

export function SmartphoneModal() {
  const open = useGameStore((s) => s.phoneOpen);
  const closePhone = useGameStore((s) => s.closePhone);
  const notifications = useGameStore((s) => s.phoneNotifications);
  const tasks = useGameStore((s) => s.tasks);
  const totalMinutes = useGameStore((s) => s.totalMinutes);
  const focusModeEnabled = useGameStore((s) => s.focusModeEnabled);
  const toggleFocusMode = useGameStore((s) => s.toggleFocusMode);
  const delegateProjectWork = useGameStore((s) => s.delegateProjectWork);
  const runActivity = useGameStore((s) => s.runActivity);
  const relationships = useGameStore((s) => s.relationships);
  const [tab, setTab] = useState<PhoneTab>('messages');

  if (!open) return null;

  const visibleNotifs = focusModeEnabled ? notifications.filter((n) => n.critical) : notifications;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Smartphone"
    >
      <div className="pixel-panel w-full max-w-md p-4 space-y-3 bg-[#101827]">
        <div className="flex items-center justify-between border-b border-slate-700 pb-2">
          <div className="flex items-center gap-2 text-sky-300 font-bold text-sm">
            <Smartphone className="w-4 h-4" />
            <span>CAMPUS PHONE</span>
            {focusModeEnabled && (
              <span className="px-1.5 py-0.5 text-[10px] bg-emerald-950 border border-emerald-500 text-emerald-300">
                FOCUS ON
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={closePhone}
            className="pixel-btn p-1 bg-slate-800 text-slate-300 cursor-pointer"
            aria-label="Close phone"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-4 gap-1.5 text-[11px]">
          <button
            type="button"
            onClick={() => setTab('messages')}
            className={`pixel-btn py-1.5 flex items-center justify-center gap-1 cursor-pointer ${
              tab === 'messages'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'bg-slate-800 text-slate-300'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Alerts
          </button>
          <button
            type="button"
            onClick={() => setTab('calendar')}
            className={`pixel-btn py-1.5 flex items-center justify-center gap-1 cursor-pointer ${
              tab === 'calendar'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            Schedule
          </button>
          <button
            type="button"
            onClick={() => setTab('team')}
            className={`pixel-btn py-1.5 flex items-center justify-center gap-1 cursor-pointer ${
              tab === 'team'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Team
          </button>
          <button
            type="button"
            onClick={() => setTab('focus')}
            className={`pixel-btn py-1.5 flex items-center justify-center gap-1 cursor-pointer ${
              tab === 'focus'
                ? 'bg-amber-500 text-slate-950 font-bold'
                : 'bg-slate-800 text-slate-300'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Focus
          </button>
        </div>

        {/* Tab Content */}
        <div className="min-h-[220px] max-h-[55vh] overflow-y-auto space-y-2 pr-1">
          {tab === 'messages' && (
            <>
              {visibleNotifs.length === 0 ? (
                <p className="text-xs text-slate-400 py-8 text-center">
                  {focusModeEnabled
                    ? 'Focus Mode active — non-critical pings muted.'
                    : 'No new messages right now.'}
                </p>
              ) : (
                visibleNotifs.map((n) => (
                  <div
                    key={n.id}
                    className={`border p-2.5 text-xs ${
                      n.critical
                        ? 'border-rose-500/60 bg-rose-950/30'
                        : 'border-slate-700 bg-slate-900/80'
                    }`}
                  >
                    <div className="flex justify-between text-[10px] text-slate-400 mb-0.5">
                      <span className="font-bold text-sky-300">{n.sender}</span>
                      <span>
                        Day {deriveGameTime(n.timestamp).day} •{' '}
                        {deriveGameTime(n.timestamp).formattedTime}
                      </span>
                    </div>
                    <p className="text-slate-200">{n.text}</p>
                  </div>
                ))
              )}
            </>
          )}

          {tab === 'calendar' && (
            <div className="space-y-2">
              {tasks.map((t) => {
                const due = deriveGameTime(t.deadlineMinutes);
                return (
                  <div key={t.id} className="border border-slate-700 bg-slate-900/80 p-2.5 text-xs">
                    <div className="flex justify-between font-bold">
                      <span className="text-amber-300">{t.name}</span>
                      <span className="text-slate-300">{t.currentProgress}%</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      Due Day {due.day} ({due.weekday}) {due.formattedTime} •{' '}
                      {formatDurationRemaining(t.deadlineMinutes - totalMinutes)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'team' && (
            <div className="space-y-3 text-xs">
              <div className="border border-slate-700 bg-slate-900/80 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sky-300">Arjun (Project Teammate)</span>
                  <span className="text-[11px] text-emerald-300">
                    Rapport: {relationships.arjun ?? 60}/100
                  </span>
                </div>
                <p className="text-slate-400">
                  Coordinate a project sprint or ask Arjun to take over a module. Takes 15m now and
                  delivers +15% project progress after 90m.
                </p>
                <button
                  type="button"
                  onClick={() => delegateProjectWork()}
                  className="pixel-btn w-full py-2 bg-sky-600 text-white font-bold cursor-pointer"
                >
                  Delegate Project Module (15m, Stress -8)
                </button>
              </div>
            </div>
          )}

          {tab === 'focus' && (
            <div className="space-y-3 text-xs">
              <div className="border border-slate-700 bg-slate-900/80 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                    <Bell className="w-3.5 h-3.5" />
                    Do Not Disturb (Focus Mode)
                  </span>
                  <span className="text-[11px] text-slate-300">
                    {focusModeEnabled ? 'ACTIVE' : 'OFF'}
                  </span>
                </div>
                <p className="text-slate-400">
                  Suppresses distracting group-chat events while keeping critical deadline alerts
                  visible.
                </p>
                <button
                  type="button"
                  onClick={toggleFocusMode}
                  className={`pixel-btn w-full py-2 font-bold cursor-pointer ${
                    focusModeEnabled
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-slate-800 text-slate-100'
                  }`}
                >
                  {focusModeEnabled ? 'Disable Focus Mode' : 'Enable Focus Mode'}
                </button>
              </div>

              <div className="border border-slate-700 bg-slate-900/80 p-3 space-y-2">
                <span className="font-bold text-amber-300">Campus Social Feed</span>
                <p className="text-slate-400">
                  Take a 30m scroll break. Slightly lowers stress (-4), but drains Focus (-15) and
                  makes zero academic progress.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    closePhone();
                    runActivity('scroll_social');
                  }}
                  className="pixel-btn w-full py-2 bg-slate-800 text-rose-300 font-bold cursor-pointer"
                >
                  Scroll Social Media (30m)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
