import { CheckCircle2, Clock, MapPin, X } from 'lucide-react';
import { computeTaskUrgency, getSortedActiveTasks } from '../../game/systems/TaskSystem';
import { deriveGameTime, formatDurationRemaining } from '../../game/systems/TimeSystem';
import { useGameStore } from '../../store/gameStore';

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  locked: { label: 'LOCKED', cls: 'bg-slate-800 text-slate-400 border-slate-600' },
  available: { label: 'AVAILABLE', cls: 'bg-sky-950 text-sky-300 border-sky-500/60' },
  in_progress: { label: 'IN PROGRESS', cls: 'bg-amber-950 text-amber-300 border-amber-500/60' },
  completed: { label: 'READY TO SUBMIT', cls: 'bg-emerald-950 text-emerald-300 border-emerald-400' },
  submitted: { label: 'SUBMITTED', cls: 'bg-emerald-900/70 text-emerald-200 border-emerald-400' },
  overdue: { label: 'OVERDUE', cls: 'bg-rose-950 text-rose-300 border-rose-500' },
  failed: { label: 'MISSED', cls: 'bg-rose-950 text-rose-400 border-rose-600' },
};

export function TaskJournalModal() {
  const open = useGameStore((s) => s.journalOpen);
  const closeJournal = useGameStore((s) => s.closeJournal);
  const tasks = useGameStore((s) => s.tasks);
  const totalMinutes = useGameStore((s) => s.totalMinutes);
  const currentScene = useGameStore((s) => s.currentScene);
  const submitTaskById = useGameStore((s) => s.submitTaskById);
  const classesAttended = useGameStore((s) => s.resources.classesAttended);
  const classesScheduled = useGameStore((s) => s.resources.classesScheduled);

  if (!open) return null;

  const sorted = getSortedActiveTasks(tasks, totalMinutes);
  const attendancePct =
    classesScheduled > 0 ? Math.round((classesAttended / classesScheduled) * 100) : 100;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Task Journal"
    >
      <div className="pixel-panel w-full max-w-2xl p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-700 pb-2">
          <div>
            <h2 className="text-base font-bold text-amber-400">RESPONSIBILITIES & DEADLINES</h2>
            <p className="text-[11px] text-slate-400">
              Attendance: {classesAttended}/{classesScheduled} ({attendancePct}% • Target 75%+)
            </p>
          </div>
          <button
            type="button"
            onClick={closeJournal}
            className="pixel-btn p-1 bg-slate-800 text-slate-300 cursor-pointer"
            aria-label="Close task journal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
          {sorted.map((task) => {
            const badge = STATUS_BADGE[task.status] ?? STATUS_BADGE.available!;
            const deadline = deriveGameTime(task.deadlineMinutes);
            const remaining = formatDurationRemaining(task.deadlineMinutes - totalMinutes);
            const urgency = Math.round(computeTaskUrgency(task, totalMinutes));
            const atValidLocation = task.submissionLocations.includes(currentScene);
            const canSubmitNow =
              task.status !== 'submitted' &&
              task.status !== 'overdue' &&
              task.status !== 'failed' &&
              atValidLocation &&
              (task.category === 'exam' || task.currentProgress >= task.requiredProgress);

            return (
              <div
                key={task.id}
                className="border border-slate-700 bg-slate-900/85 p-3 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-100">{task.name}</span>
                    <span className={`px-1.5 py-0.5 text-[10px] border font-bold ${badge.cls}`}>
                      {badge.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    {urgency > 0 && (
                      <span className="text-rose-300 font-bold">Urgency {urgency}</span>
                    )}
                    <span className="text-slate-300 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-amber-400" />
                      Due Day {deadline.day} {deadline.formattedTime} ({remaining})
                    </span>
                  </div>
                </div>

                <p className="text-xs text-slate-400">{task.description}</p>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-3 flex-1 min-w-[180px]">
                    <div className="flex-1 h-2.5 bg-slate-950 border border-slate-700 overflow-hidden">
                      <div
                        className="h-full bg-sky-400"
                        style={{ width: `${task.currentProgress}%` }}
                      />
                    </div>
                    <span className="text-xs font-bold text-sky-300">{task.currentProgress}%</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {task.submissionLocations.map((s) => s.toUpperCase()).join(' / ')}
                    </span>
                    {task.status === 'submitted' ? (
                      <span className="flex items-center gap-1 text-xs text-emerald-400 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Done
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!canSubmitNow}
                        onClick={() => submitTaskById(task.id)}
                        className={`pixel-btn px-2.5 py-1 text-xs font-bold ${
                          canSubmitNow
                            ? 'bg-emerald-500 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
                        }`}
                      >
                        {task.category === 'exam' ? 'Take Exam' : 'Submit'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
