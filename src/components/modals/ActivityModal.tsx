import { CheckCircle2, Clock, X } from 'lucide-react';
import { previewActivity } from '../../game/systems/ActivitySystem';
import { canSubmitTask } from '../../game/systems/TaskSystem';
import { useGameStore } from '../../store/gameStore';

function formatDeltaBadge(label: string, val: number | undefined, invertGood = false) {
  if (!val) return null;
  const positive = val > 0;
  const good = invertGood ? !positive : positive;
  return (
    <span
      key={label}
      className={`px-1.5 py-0.5 text-[11px] border ${
        good
          ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-300'
          : 'bg-rose-950/80 border-rose-500/60 text-rose-300'
      }`}
    >
      {label} {positive ? `+${val}` : val}
    </span>
  );
}

export function ActivityModal() {
  const modal = useGameStore((s) => s.activeActivityModal);
  const resources = useGameStore((s) => s.resources);
  const totalMinutes = useGameStore((s) => s.totalMinutes);
  const cooldowns = useGameStore((s) => s.cooldowns);
  const tasks = useGameStore((s) => s.tasks);
  const currentScene = useGameStore((s) => s.currentScene);
  const closeActivityModal = useGameStore((s) => s.closeActivityModal);
  const runActivity = useGameStore((s) => s.runActivity);
  const submitTaskById = useGameStore((s) => s.submitTaskById);

  if (!modal) return null;

  const submittableTasks = (modal.submittableTaskIds ?? [])
    .map((id) => tasks.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={modal.title}
    >
      <div className="pixel-panel w-full max-w-lg p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-700 pb-2">
          <h2 className="text-base font-bold text-amber-400">{modal.title}</h2>
          <button
            type="button"
            onClick={closeActivityModal}
            className="pixel-btn p-1 bg-slate-800 text-slate-300 cursor-pointer"
            aria-label="Close activity menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 max-h-[65vh] overflow-y-auto pr-1">
          {submittableTasks.map((task) => {
            const check = canSubmitTask(task, currentScene);
            return (
              <div
                key={task.id}
                className="border border-emerald-600/50 bg-emerald-950/25 p-3 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {task.name} ({task.currentProgress}%)
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    {task.status === 'submitted'
                      ? 'Already submitted!'
                      : check.ok
                        ? 'Ready for final submission.'
                        : check.reason}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!check.ok}
                  onClick={() => {
                    const res = submitTaskById(task.id);
                    if (res.ok) closeActivityModal();
                  }}
                  className={`pixel-btn px-3 py-1.5 text-xs font-bold shrink-0 ${
                    check.ok
                      ? 'bg-emerald-500 text-slate-950 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
                  }`}
                >
                  {task.category === 'exam' ? 'Take Exam' : 'Submit'}
                </button>
              </div>
            );
          })}

          {modal.activityIds.map((id) => {
            const preview = previewActivity(id, resources, totalMinutes, cooldowns);
            if (!preview) return null;
            const { activity, canRun, reason, efficiency, expectedDeltas } = preview;

            return (
              <div
                key={id}
                className="border border-slate-700 bg-slate-900/80 p-3 flex flex-col gap-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-100">{activity.name}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">{activity.description}</p>
                  </div>
                  <span className="shrink-0 flex items-center gap-1 text-xs text-sky-300 font-bold">
                    <Clock className="w-3.5 h-3.5" />
                    {activity.durationMinutes}m
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {formatDeltaBadge('Energy', expectedDeltas.energy)}
                  {formatDeltaBadge('Focus', expectedDeltas.focus)}
                  {formatDeltaBadge('Stress', expectedDeltas.stress, true)}
                  {formatDeltaBadge('Hunger', expectedDeltas.hunger, true)}
                  {formatDeltaBadge('₹', expectedDeltas.money)}
                  {formatDeltaBadge('Exam Prep', expectedDeltas.academicPrep)}
                  {formatDeltaBadge('Project', expectedDeltas.projectProgress)}
                  {formatDeltaBadge('Assignment', expectedDeltas.assignmentProgress)}
                  {activity.scaledByEfficiency && (
                    <span className="px-1.5 py-0.5 text-[11px] border border-sky-500/40 bg-sky-950/60 text-sky-300">
                      Efficiency {Math.round(efficiency * 100)}%
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between pt-1">
                  {reason ? (
                    <span className="text-[11px] text-rose-400">{reason}</span>
                  ) : (
                    <span className="text-[11px] text-slate-400">Ready</span>
                  )}
                  <button
                    type="button"
                    disabled={!canRun}
                    onClick={() => runActivity(id)}
                    className={`pixel-btn px-3 py-1.5 text-xs font-bold ${
                      canRun
                        ? 'bg-amber-500 text-slate-950 hover:bg-amber-400 cursor-pointer'
                        : 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
                    }`}
                  >
                    Start
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
