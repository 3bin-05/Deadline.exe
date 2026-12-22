import { Award, RotateCcw } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';

export function EndGameModal() {
  const screen = useGameStore((s) => s.screen);
  const campaignSummary = useGameStore((s) => s.campaignSummary);
  const campaignMode = useGameStore((s) => s.campaignMode);
  const difficulty = useGameStore((s) => s.difficulty);
  const bestScore = useGameStore((s) => s.bestScore);
  const resetCampaign = useGameStore((s) => s.resetCampaign);
  const returnToMainMenu = useGameStore((s) => s.returnToMainMenu);

  if (screen !== 'ended' || !campaignSummary) return null;

  const { score, ending, decisions } = campaignSummary;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Campaign Complete"
    >
      <div className="pixel-panel w-full max-w-xl p-6 space-y-4 my-auto">
        <div className="flex items-center justify-between border-b border-slate-700 pb-3">
          <div>
            <p className="text-[11px] text-amber-400 font-bold tracking-wider uppercase">
              Campaign Ending Unlocked
            </p>
            <h2 className="text-xl font-bold text-slate-100 flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              {ending.title}
            </h2>
            <p className="text-xs text-sky-300">{ending.subtitle}</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-emerald-400">{score.totalScore}/100</div>
            <div className="text-[11px] text-slate-400">Best: {bestScore}/100</div>
          </div>
        </div>

        <p className="text-xs text-slate-300 leading-relaxed">{ending.summary}</p>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
          <div className="border border-slate-700 bg-slate-900/80 p-2">
            <div className="text-[10px] text-slate-400">EXAM (25%)</div>
            <div className="text-sm font-bold text-sky-300">{score.examScore}</div>
          </div>
          <div className="border border-slate-700 bg-slate-900/80 p-2">
            <div className="text-[10px] text-slate-400">PROJECT (25%)</div>
            <div className="text-sm font-bold text-emerald-300">{score.projectScore}</div>
          </div>
          <div className="border border-slate-700 bg-slate-900/80 p-2">
            <div className="text-[10px] text-slate-400">ASSIGN (15%)</div>
            <div className="text-sm font-bold text-amber-300">{score.assignmentScore}</div>
          </div>
          <div className="border border-slate-700 bg-slate-900/80 p-2">
            <div className="text-[10px] text-slate-400">ATTEND (15%)</div>
            <div className="text-sm font-bold text-purple-300">{score.attendanceScore}</div>
          </div>
          <div className="border border-slate-700 bg-slate-900/80 p-2 col-span-2 sm:col-span-1">
            <div className="text-[10px] text-slate-400">WELLBEING (20%)</div>
            <div className="text-sm font-bold text-rose-300">{score.wellBeingScore}</div>
          </div>
        </div>

        <div className="border border-amber-500/40 bg-amber-950/25 p-3 text-xs text-amber-200">
          <strong>Takeaway:</strong> {ending.advice}
        </div>

        {decisions.length > 0 && (
          <div className="space-y-1">
            <div className="text-[11px] font-bold text-slate-400 uppercase">Key Decisions</div>
            <ul className="text-xs text-slate-300 list-disc pl-4 space-y-0.5 max-h-24 overflow-y-auto">
              {decisions.slice(-6).map((d, i) => (
                <li key={i}>{d}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={returnToMainMenu}
            className="pixel-btn px-4 py-2 bg-slate-800 text-slate-200 font-bold text-xs cursor-pointer"
          >
            Main Menu
          </button>
          <button
            type="button"
            onClick={() => resetCampaign(campaignMode, difficulty)}
            className="pixel-btn px-4 py-2 bg-amber-500 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Play Again
          </button>
        </div>
      </div>
    </div>
  );
}
