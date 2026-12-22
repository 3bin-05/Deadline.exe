import { MessageCircle, X } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';

export function DialogueModal() {
  const session = useGameStore((s) => s.activeDialogue);
  const replyText = useGameStore((s) => s.dialogueReply);
  const cooldowns = useGameStore((s) => s.cooldowns);
  const totalMinutes = useGameStore((s) => s.totalMinutes);
  const relationships = useGameStore((s) => s.relationships);
  const chooseNPCOption = useGameStore((s) => s.chooseNPCOption);
  const closeDialogue = useGameStore((s) => s.closeDialogue);

  if (!session) return null;

  const rapport = relationships[session.npcId] ?? 50;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`Dialogue with ${session.npcName}`}
    >
      <div className="pixel-panel w-full max-w-lg p-5 space-y-4">
        <div className="flex items-start gap-3 border-b border-slate-700 pb-3">
          <img
            src={`/assets/portraits/portrait_${session.npcId}.png`}
            alt={session.npcName}
            className="w-16 h-16 border-2 border-slate-600 shrink-0"
          />
          <div className="flex-1">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-amber-400 flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4" />
                {session.npcName}
              </h2>
              <button
                type="button"
                onClick={closeDialogue}
                className="pixel-btn p-1 bg-slate-800 text-slate-300 cursor-pointer"
                aria-label="Close dialogue"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-[11px] text-sky-300">
              {session.npcRole} • Rapport {rapport}/100
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-200 leading-relaxed bg-slate-900/70 border border-slate-700 p-3">
          {replyText ?? session.greeting}
        </p>

        {replyText ? (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={closeDialogue}
              className="pixel-btn px-4 py-2 bg-amber-500 text-slate-950 font-bold text-xs cursor-pointer"
            >
              Continue
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {session.options.map((opt) => {
              const readyAt = opt.cooldownKey ? (cooldowns[opt.cooldownKey] ?? 0) : 0;
              const onCooldown = totalMinutes < readyAt;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={onCooldown}
                  onClick={() => chooseNPCOption(opt.id)}
                  className={`pixel-btn w-full text-left px-3 py-2 text-xs font-bold ${
                    onCooldown
                      ? 'bg-slate-900 text-slate-500 border-slate-800 cursor-not-allowed'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-100 cursor-pointer'
                  }`}
                >
                  {opt.label}
                  {onCooldown && (
                    <span className="block text-[10px] text-rose-400">
                      Available in {readyAt - totalMinutes}m
                    </span>
                  )}
                </button>
              );
            })}
            <button
              type="button"
              onClick={closeDialogue}
              className="pixel-btn w-full py-1.5 bg-slate-900 text-slate-300 text-xs cursor-pointer"
            >
              Leave
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
