import { BookOpen, CheckCircle2, Clock, Laptop, Terminal, X } from 'lucide-react';
import { previewActivity } from '../../game/systems/ActivitySystem';
import { canSubmitTask } from '../../game/systems/TaskSystem';
import { useGameStore } from '../../store/gameStore';

function formatDeltaBadge(
  label: string,
  val: number | undefined,
  invertGood = false,
  theme: 'default' | 'book' | 'laptop' = 'default'
) {
  if (!val) return null;
  const positive = val > 0;
  const good = invertGood ? !positive : positive;

  if (theme === 'book') {
    return (
      <span
        key={label}
        className={`px-1.5 py-0.5 text-[11px] font-bold border ${
          good
            ? 'bg-emerald-100 border-emerald-700/50 text-emerald-900'
            : 'bg-rose-100 border-rose-700/50 text-rose-900'
        }`}
      >
        {label} {positive ? `+${val}` : val}
      </span>
    );
  }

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

  const theme = modal.theme ?? 'default';
  const submittableTasks = (modal.submittableTaskIds ?? [])
    .map((id) => tasks.find((t) => t.id === id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const renderCards = () => (
    <div className="space-y-3 max-h-[60vh] overflow-y-auto pr-1">
      {submittableTasks.map((task) => {
        const check = canSubmitTask(task, currentScene);
        if (theme === 'book') {
          return (
            <div
              key={task.id}
              className="border-2 border-emerald-800/45 bg-emerald-50/90 p-3 flex items-center justify-between gap-3 shadow-sm"
            >
              <div>
                <div className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {task.name} ({task.currentProgress}%)
                </div>
                <p className="text-[11px] text-stone-700 mt-0.5">
                  {task.status === 'submitted'
                    ? 'Already stamped & submitted!'
                    : check.ok
                      ? 'Ready for faculty submission.'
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
                className={`px-3 py-1.5 text-xs font-bold border-2 shrink-0 ${
                  check.ok
                    ? 'bg-emerald-700 text-amber-50 border-emerald-900 hover:bg-emerald-600 cursor-pointer'
                    : 'bg-stone-200 text-stone-500 border-stone-300 cursor-not-allowed'
                }`}
              >
                {task.category === 'exam' ? 'Take Exam' : 'Submit'}
              </button>
            </div>
          );
        }

        return (
          <div
            key={task.id}
            className={`border p-3 flex items-center justify-between gap-3 ${
              theme === 'laptop'
                ? 'border-emerald-500/40 bg-[#0b1510] rounded'
                : 'border-emerald-600/50 bg-emerald-950/25'
            }`}
          >
            <div>
              <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                {theme === 'laptop' ? `git push :: ${task.name}` : task.name} (
                {task.currentProgress}%)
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

        if (theme === 'book') {
          return (
            <div
              key={id}
              className="border border-amber-900/25 bg-[#fffdf7]/90 p-3 flex flex-col gap-2 shadow-sm"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(transparent, transparent 21px, rgba(148, 163, 184, 0.25) 22px)',
              }}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#2b1d0e]">{activity.name}</h3>
                  <p className="text-xs text-[#574230] mt-0.5">{activity.description}</p>
                </div>
                <span className="shrink-0 flex items-center gap-1 text-xs text-amber-900 font-bold bg-amber-100 border border-amber-700/30 px-1.5 py-0.5">
                  <Clock className="w-3.5 h-3.5" />
                  {activity.durationMinutes}m
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {formatDeltaBadge('Energy', expectedDeltas.energy, false, 'book')}
                {formatDeltaBadge('Focus', expectedDeltas.focus, false, 'book')}
                {formatDeltaBadge('Stress', expectedDeltas.stress, true, 'book')}
                {formatDeltaBadge('Hunger', expectedDeltas.hunger, true, 'book')}
                {formatDeltaBadge('₹', expectedDeltas.money, false, 'book')}
                {formatDeltaBadge('Exam Prep', expectedDeltas.academicPrep, false, 'book')}
                {formatDeltaBadge('Project', expectedDeltas.projectProgress, false, 'book')}
                {formatDeltaBadge('Assignment', expectedDeltas.assignmentProgress, false, 'book')}
                {activity.scaledByEfficiency && (
                  <span className="px-1.5 py-0.5 text-[11px] font-bold border border-sky-700/40 bg-sky-100 text-sky-900">
                    Efficiency {Math.round(efficiency * 100)}%
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between pt-1">
                {reason ? (
                  <span className="text-[11px] font-bold text-rose-700">{reason}</span>
                ) : (
                  <span className="text-[11px] text-stone-600 italic">Open page ready</span>
                )}
                <button
                  type="button"
                  disabled={!canRun}
                  onClick={() => runActivity(id)}
                  className={`px-3.5 py-1.5 text-xs font-bold border-2 ${
                    canRun
                      ? 'bg-[#8b261d] text-amber-50 border-[#4d140e] hover:bg-[#a32e24] cursor-pointer shadow-sm'
                      : 'bg-stone-200 text-stone-500 border-stone-300 cursor-not-allowed'
                  }`}
                >
                  Start
                </button>
              </div>
            </div>
          );
        }

        if (theme === 'laptop') {
          return (
            <div
              key={id}
              className="rounded border border-slate-700 bg-[#161b22] p-3 flex flex-col gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-sky-300 flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                    {activity.name}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">{activity.description}</p>
                </div>
                <span className="shrink-0 flex items-center gap-1 text-xs text-amber-300 font-bold bg-slate-900 border border-slate-700 px-1.5 py-0.5 rounded">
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
                    CPU/Focus {Math.round(efficiency * 100)}%
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between pt-1">
                {reason ? (
                  <span className="text-[11px] text-rose-400">{reason}</span>
                ) : (
                  <span className="text-[11px] text-emerald-400 font-mono">$ status: ready</span>
                )}
                <button
                  type="button"
                  disabled={!canRun}
                  onClick={() => runActivity(id)}
                  className={`pixel-btn px-3 py-1.5 text-xs font-bold ${
                    canRun
                      ? 'bg-sky-500 text-slate-950 hover:bg-sky-400 cursor-pointer'
                      : 'bg-slate-800 text-slate-500 border-slate-700 cursor-not-allowed'
                  }`}
                >
                  Start
                </button>
              </div>
            </div>
          );
        }

        // Default panel (used by Bed, Campus bench, Cafeteria)
        return (
          <div key={id} className="border border-slate-700 bg-slate-900/80 p-3 flex flex-col gap-2">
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
  );

  // --- THEME 1: DIEGETIC OPEN BOOK / NOTEBOOK INTERFACE ---
  if (theme === 'book') {
    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4"
        role="dialog"
        aria-modal="true"
        aria-label={modal.title}
        data-modal-theme="book"
      >
        {/* Hardcover Leather Book Cover */}
        <div className="relative w-full max-w-xl rounded-lg border-4 border-[#3e2212] bg-[#5c331b] p-2.5 shadow-[0_10px_0_#1e1008,0_20px_40px_rgba(0,0,0,0.8)]">
          {/* Bookmark ribbon */}
          <div className="absolute -bottom-3 right-8 w-5 h-7 bg-[#991b1b] border-x border-b border-[#450a0a] shadow-md" />
          {/* Cream Ruled Paper Pages */}
          <div className="relative rounded border-2 border-[#c8b38a] bg-[#f7edd4] text-[#2b1d0e] p-4 pl-6 space-y-3 shadow-inner">
            {/* Red margin rule line */}
            <div className="pointer-events-none absolute top-0 bottom-0 left-4 w-[2px] bg-rose-400/45" />

            <div className="flex items-center justify-between border-b-2 border-[#c8b38a] pb-2">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#8b261d]" />
                <h2 className="text-sm sm:text-base font-bold text-[#2b1d0e]">{modal.title}</h2>
              </div>
              <button
                type="button"
                onClick={closeActivityModal}
                className="p-1 rounded bg-[#e8d9b8] border border-[#b89f72] text-[#4a321d] hover:bg-[#decba2] cursor-pointer"
                aria-label="Close activity menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {renderCards()}
          </div>
        </div>
      </div>
    );
  }

  // --- THEME 2: DIEGETIC LAPTOP / TERMINAL INTERFACE ---
  if (theme === 'laptop') {
    return (
      <div
        className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
        role="dialog"
        aria-modal="true"
        aria-label={modal.title}
        data-modal-theme="laptop"
      >
        <div className="w-full max-w-xl flex flex-col items-center">
          {/* Laptop Screen Lid */}
          <div className="w-full rounded-t-xl border-4 border-slate-700 bg-[#0d1117] p-3 shadow-2xl">
            {/* Webcam & Top Bezel */}
            <div className="flex justify-center mb-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500/70 border border-slate-600" />
            </div>

            {/* OS Window Chrome */}
            <div className="rounded border border-slate-700 bg-[#010409] overflow-hidden">
              <div className="flex items-center justify-between bg-[#161b22] border-b border-slate-700 px-3 py-2">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5 mr-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  </div>
                  <Laptop className="w-3.5 h-3.5 text-sky-400" />
                  <h2 className="text-xs sm:text-sm font-bold text-slate-100">{modal.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={closeActivityModal}
                  className="px-1.5 py-0.5 rounded bg-slate-800 border border-slate-600 text-slate-300 hover:text-white cursor-pointer"
                  aria-label="Close activity menu"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="p-3.5 space-y-3">{renderCards()}</div>
            </div>
          </div>

          {/* Brushed Aluminum Laptop Base Lip & Trackpad Notch */}
          <div className="w-[104%] h-4 rounded-b-xl bg-gradient-to-b from-slate-400 to-slate-600 border-2 border-slate-700 flex justify-center items-start shadow-lg">
            <div className="w-16 h-1.5 rounded-b bg-slate-700" />
          </div>
        </div>
      </div>
    );
  }

  // --- THEME 3: DEFAULT INTERFACE (Bed, Campus bench, Cafeteria) ---
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={modal.title}
      data-modal-theme="default"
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

        {renderCards()}
      </div>
    </div>
  );
}
