import { useEffect, useState } from 'react';
import { AlertCircle, Sparkles } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';

export function EventModal() {
  const activeEvent = useGameStore((s) => s.activeEvent);
  const resolveActiveEvent = useGameStore((s) => s.resolveActiveEvent);
  const money = useGameStore((s) => s.resources.money);
  const disableTypewriter = useGameStore((s) => s.accessibility.disableTypewriter);

  const [typedLen, setTypedLen] = useState(0);

  const fullText = activeEvent?.description ?? '';
  const isComplete = disableTypewriter || typedLen >= fullText.length;

  useEffect(() => {
    if (!activeEvent) {
      setTypedLen(0);
      return;
    }
    if (disableTypewriter) {
      setTypedLen(activeEvent.description.length);
      return;
    }
    setTypedLen(0);
    const id = window.setInterval(() => {
      setTypedLen((prev) => {
        if (prev >= activeEvent.description.length) {
          window.clearInterval(id);
          return prev;
        }
        return prev + 3;
      });
    }, 18);
    return () => window.clearInterval(id);
  }, [activeEvent, disableTypewriter]);

  if (!activeEvent) return null;

  const portraitSrc = activeEvent.speakerId
    ? `/assets/portraits/portrait_${activeEvent.speakerId}.png`
    : null;

  const badgeColor =
    activeEvent.severity === 'critical'
      ? 'bg-rose-950 text-rose-300 border-rose-500'
      : activeEvent.severity === 'positive'
        ? 'bg-emerald-950 text-emerald-300 border-emerald-500'
        : activeEvent.severity === 'warning'
          ? 'bg-amber-950 text-amber-300 border-amber-500'
          : 'bg-sky-950 text-sky-300 border-sky-500';

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={activeEvent.title}
    >
      <div className="pixel-panel w-full max-w-lg p-5 space-y-4">
        <div className="flex items-start gap-3 border-b border-slate-700 pb-3">
          {portraitSrc && (
            <img
              src={portraitSrc}
              alt={activeEvent.speakerId ?? 'Speaker'}
              className="w-16 h-16 border-2 border-slate-600 shrink-0"
            />
          )}
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-1">
              <span
                className={`px-1.5 py-0.5 text-[10px] border font-bold uppercase ${badgeColor}`}
              >
                {activeEvent.category}
              </span>
              {activeEvent.severity === 'positive' ? (
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <AlertCircle className="w-3.5 h-3.5 text-amber-400" />
              )}
            </div>
            <h2 className="text-base font-bold text-slate-100">{activeEvent.title}</h2>
          </div>
        </div>

        <div
          onClick={() => setTypedLen(fullText.length)}
          className="text-xs text-slate-200 leading-relaxed min-h-[54px] cursor-pointer"
          title={isComplete ? undefined : 'Click to show full text'}
        >
          {isComplete ? fullText : fullText.slice(0, typedLen)}
          {!isComplete && <span className="text-amber-400 animate-pulse">▌</span>}
        </div>

        <div className="space-y-2 pt-1">
          {activeEvent.choices.map((choice) => {
            const affordable = choice.minMoney === undefined || money >= choice.minMoney;
            return (
              <button
                key={choice.id}
                type="button"
                disabled={!affordable}
                onClick={() => resolveActiveEvent(choice.id)}
                className={`pixel-btn w-full text-left px-3 py-2.5 text-xs font-bold ${
                  affordable
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer'
                    : 'bg-slate-900 text-slate-500 border-slate-800 cursor-not-allowed'
                }`}
              >
                {choice.label}
                {!affordable && (
                  <span className="block text-[10px] text-rose-400 mt-0.5">
                    Insufficient funds (needs ₹{choice.minMoney})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
