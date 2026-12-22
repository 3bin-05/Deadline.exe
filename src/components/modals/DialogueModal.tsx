import { useEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { useGameStore } from '../../store/gameStore';

export function DialogueModal() {
  const session = useGameStore((s) => s.activeDialogue);
  const replyText = useGameStore((s) => s.dialogueReply);
  const cooldowns = useGameStore((s) => s.cooldowns);
  const totalMinutes = useGameStore((s) => s.totalMinutes);
  const relationships = useGameStore((s) => s.relationships);
  const disableTypewriter = useGameStore((s) => s.accessibility.disableTypewriter);
  const chooseNPCOption = useGameStore((s) => s.chooseNPCOption);
  const closeDialogue = useGameStore((s) => s.closeDialogue);

  const [typedLen, setTypedLen] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const displayedText = replyText ?? session?.greeting ?? '';
  const isComplete = disableTypewriter || typedLen >= displayedText.length;

  useEffect(() => {
    if (!session) {
      setTypedLen(0);
      setSelectedIdx(0);
      return;
    }
    if (disableTypewriter) {
      setTypedLen(displayedText.length);
      return;
    }
    setTypedLen(0);
    const id = window.setInterval(() => {
      setTypedLen((prev) => {
        if (prev >= displayedText.length) {
          window.clearInterval(id);
          return prev;
        }
        return prev + 3;
      });
    }, 18);
    return () => window.clearInterval(id);
  }, [session, displayedText, disableTypewriter]);

  useEffect(() => {
    if (!session) return;
    const totalChoices = session.options.length + 1; // options + Leave
    const onKey = (e: KeyboardEvent) => {
      if (replyText) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          closeDialogue();
        }
        return;
      }
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        setSelectedIdx((i) => (i - 1 + totalChoices) % totalChoices);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setSelectedIdx((i) => (i + 1) % totalChoices);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (!isComplete) {
          setTypedLen(displayedText.length);
          return;
        }
        if (selectedIdx < session.options.length) {
          const opt = session.options[selectedIdx];
          if (opt) {
            const readyAt = opt.cooldownKey ? (cooldowns[opt.cooldownKey] ?? 0) : 0;
            if (totalMinutes >= readyAt) {
              chooseNPCOption(opt.id);
            }
          }
        } else {
          closeDialogue();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [
    session,
    replyText,
    selectedIdx,
    isComplete,
    displayedText.length,
    cooldowns,
    totalMinutes,
    chooseNPCOption,
    closeDialogue,
  ]);

  if (!session) return null;

  const rapport = relationships[session.npcId] ?? 50;

  // Classic JRPG semi-translucent slate frame with silver-blue beveled border
  const rpgFrameStyle =
    'rounded-[4px] border-2 border-[#a8c4da] bg-gradient-to-b from-[#1e2936]/92 via-[#151d28]/94 to-[#0f151f]/96 shadow-[inset_0_0_0_1px_#2d3e52,0_6px_18px_rgba(0,0,0,0.65)]';

  return (
    <div
      className="pointer-events-none fixed inset-0 z-40 flex flex-col justify-end p-3 sm:p-5 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      role="dialog"
      aria-modal="true"
      aria-label={`Dialogue with ${session.npcName}`}
    >
      <div className="pointer-events-auto mx-auto w-full max-w-4xl flex flex-col">
        {/* Floating Choice Box stacked above-right of the main dialogue box */}
        {!replyText && (
          <div className="flex justify-end mb-2">
            <div
              className={`${rpgFrameStyle} w-full sm:w-auto sm:min-w-[360px] max-w-xl p-1.5 space-y-1`}
            >
              {session.options.map((opt, idx) => {
                const readyAt = opt.cooldownKey ? (cooldowns[opt.cooldownKey] ?? 0) : 0;
                const onCooldown = totalMinutes < readyAt;
                const isSelected = selectedIdx === idx;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={onCooldown}
                    onMouseEnter={() => setSelectedIdx(idx)}
                    onClick={() => chooseNPCOption(opt.id)}
                    className={`w-full text-left px-3 py-1.5 text-xs sm:text-[13px] rounded-[2px] flex items-center justify-between gap-2 transition-colors ${
                      onCooldown
                        ? 'text-slate-500 cursor-not-allowed'
                        : isSelected
                          ? 'bg-[#6b8cae]/45 text-white border border-[#b8d4ea]/60 cursor-pointer'
                          : 'text-slate-100 hover:bg-[#6b8cae]/30 border border-transparent cursor-pointer'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <ChevronRight
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isSelected && !onCooldown ? 'text-amber-300 opacity-100' : 'opacity-0'
                        }`}
                      />
                      <span>
                        <span className="text-sky-300 font-semibold">(Rapport {rapport})</span>{' '}
                        {opt.label}
                      </span>
                    </span>
                    {onCooldown && (
                      <span className="text-[10px] text-rose-300 shrink-0">
                        Wait {readyAt - totalMinutes}m
                      </span>
                    )}
                  </button>
                );
              })}

              {/* Leave / Cancel row */}
              <button
                type="button"
                onMouseEnter={() => setSelectedIdx(session.options.length)}
                onClick={closeDialogue}
                className={`w-full text-left px-3 py-1.5 text-xs sm:text-[13px] rounded-[2px] flex items-center gap-1.5 transition-colors cursor-pointer ${
                  selectedIdx === session.options.length
                    ? 'bg-[#6b8cae]/45 text-white border border-[#b8d4ea]/60'
                    : 'text-slate-300 hover:bg-[#6b8cae]/30 border border-transparent'
                }`}
              >
                <ChevronRight
                  className={`w-3.5 h-3.5 shrink-0 ${
                    selectedIdx === session.options.length
                      ? 'text-amber-300 opacity-100'
                      : 'opacity-0'
                  }`}
                />
                <span>Never mind (Leave)</span>
              </button>
            </div>
          </div>
        )}

        {/* Protruding Top-Left Nameplate Tab */}
        <div className="flex items-end justify-between px-1">
          <div
            className={`${rpgFrameStyle} border-b-0 rounded-b-none px-4 py-1 text-xs sm:text-sm font-bold text-slate-100 tracking-wide`}
          >
            {session.npcName}
          </div>
          <div className="text-[10px] px-2 py-0.5 mb-0.5 rounded bg-[#0f151f]/85 border border-[#6b8cae]/50 text-sky-200">
            {session.npcRole} • Rapport {rapport}/100
          </div>
        </div>

        {/* Bottom-Docked Main RPG Dialogue Box */}
        <div
          onClick={() => {
            if (!isComplete) setTypedLen(displayedText.length);
          }}
          className={`${rpgFrameStyle} p-3 sm:p-4 flex items-center gap-3 sm:gap-4 min-h-[104px] sm:min-h-[116px]`}
        >
          {/* Left Character Portrait */}
          <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-[2px] border-2 border-[#7fa0bd] bg-[#0c121b] overflow-hidden shadow-inner">
            <img
              src={`/assets/portraits/portrait_${session.npcId}.png`}
              alt={session.npcName}
              className="w-full h-full object-cover"
            />
          </div>

          {/* Right Dialogue Text & Continue Advance */}
          <div className="flex-1 flex flex-col justify-between min-h-[76px] sm:min-h-[84px]">
            <p className="text-xs sm:text-sm text-slate-100 leading-relaxed font-medium">
              {isComplete ? displayedText : displayedText.slice(0, typedLen)}
              {!isComplete && <span className="text-sky-300 animate-pulse">▌</span>}
            </p>

            <div className="flex items-center justify-between pt-2">
              <span className="text-[10px] text-slate-400">
                {replyText
                  ? 'Click Continue or press Enter'
                  : '↑/↓ Select • Enter Confirm • Esc Exit'}
              </span>

              {replyText ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeDialogue();
                  }}
                  className="px-3.5 py-1 rounded-[2px] bg-[#6b8cae]/45 hover:bg-[#6b8cae]/65 border border-[#b8d4ea] text-xs font-bold text-white flex items-center gap-1 cursor-pointer"
                >
                  <span>Continue</span>
                  <span className="text-amber-300 text-[10px] animate-bounce">▼</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeDialogue();
                  }}
                  className="px-2 py-0.5 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                  aria-label="Close dialogue"
                >
                  [Esc]
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
