import { Component, type ErrorInfo, type ReactNode, useEffect, useState } from 'react';
import { GameContainer } from './GameContainer';
import { TouchControls } from '../components/controls/TouchControls';
import { GameplayHud } from '../components/hud/GameplayHud';
import { TaskJournalModal } from '../components/journal/TaskJournalModal';
import { EndGameModal } from '../components/menus/EndGameModal';
import { MainMenu } from '../components/menus/MainMenu';
import { PauseMenu } from '../components/menus/PauseMenu';
import { ActivityModal } from '../components/modals/ActivityModal';
import { DialogueModal } from '../components/modals/DialogueModal';
import { EventModal } from '../components/modals/EventModal';
import { SettingsModal } from '../components/modals/SettingsModal';
import { SmartphoneModal } from '../components/phone/SmartphoneModal';
import { useGameStore } from '../store/gameStore';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

class AppErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, errorMessage: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Deadline.exe UI Error:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="w-screen h-screen flex items-center justify-center bg-[#0e1118] text-[#eef2f7] p-6">
          <div className="pixel-panel max-w-md p-6 text-center space-y-4">
            <h1 className="text-xl font-bold text-rose-400">System Crash Recovery</h1>
            <p className="text-sm text-slate-300">{this.state.errorMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="pixel-btn px-4 py-2 bg-amber-500 text-slate-950 font-bold cursor-pointer"
            >
              Reload Game
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function GameOverlayShell() {
  const screen = useGameStore((s) => s.screen);
  const interactPrompt = useGameStore((s) => s.interactPrompt);
  const statusBanner = useGameStore((s) => s.statusBanner);
  const setStatusBanner = useGameStore((s) => s.setStatusBanner);
  const togglePause = useGameStore((s) => s.togglePause);
  const toggleJournal = useGameStore((s) => s.toggleJournal);
  const togglePhone = useGameStore((s) => s.togglePhone);
  const journalOpen = useGameStore((s) => s.journalOpen);
  const closeJournal = useGameStore((s) => s.closeJournal);
  const phoneOpen = useGameStore((s) => s.phoneOpen);
  const closePhone = useGameStore((s) => s.closePhone);
  const settingsOpen = useGameStore((s) => s.settingsOpen);
  const closeSettings = useGameStore((s) => s.closeSettings);
  const activeActivityModal = useGameStore((s) => s.activeActivityModal);
  const closeActivityModal = useGameStore((s) => s.closeActivityModal);
  const activeDialogue = useGameStore((s) => s.activeDialogue);
  const closeDialogue = useGameStore((s) => s.closeDialogue);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (settingsOpen) {
          closeSettings();
        } else if (activeActivityModal) {
          closeActivityModal();
        } else if (activeDialogue) {
          closeDialogue();
        } else if (journalOpen) {
          closeJournal();
        } else if (phoneOpen) {
          closePhone();
        } else {
          togglePause();
        }
      } else if (e.key === 'Tab' && screen === 'playing') {
        e.preventDefault();
        toggleJournal();
      } else if ((e.key === 'f' || e.key === 'F') && screen === 'playing') {
        togglePhone();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeActivityModal,
    activeDialogue,
    closeActivityModal,
    closeDialogue,
    closeJournal,
    closePhone,
    closeSettings,
    journalOpen,
    phoneOpen,
    screen,
    settingsOpen,
    toggleJournal,
    togglePause,
    togglePhone,
  ]);

  return (
    <>
      <MainMenu />
      <GameplayHud />

      {statusBanner && screen === 'playing' && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 pixel-panel px-4 py-2 text-xs text-sky-200 flex items-center gap-3">
          <span>{statusBanner}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-amber-400 font-bold cursor-pointer"
          >
            [OK]
          </button>
        </div>
      )}

      {interactPrompt && screen === 'playing' && (
        <div
          data-testid="interact-prompt"
          className="pointer-events-none fixed bottom-6 left-1/2 -translate-x-1/2 z-20 pixel-panel px-4 py-2 text-xs flex items-center gap-2"
        >
          <span className="px-1.5 py-0.5 bg-amber-500 text-slate-950 font-bold">E</span>
          <span className="font-bold text-amber-300">{interactPrompt.label}</span>
          <span className="text-slate-300">— {interactPrompt.actionHint}</span>
        </div>
      )}

      <ActivityModal />
      <DialogueModal />
      <EventModal />
      <TaskJournalModal />
      <SmartphoneModal />
      <PauseMenu />
      <SettingsModal />
      <EndGameModal />
      {screen === 'playing' && (
        <TouchControls
          onOpenPhone={togglePhone}
          onOpenTasks={toggleJournal}
          onTogglePause={togglePause}
        />
      )}
    </>
  );
}

export function App() {
  const [engineError, setEngineError] = useState<string | null>(null);
  const currentScene = useGameStore((s) => s.currentScene);

  return (
    <AppErrorBoundary>
      <main
        data-scene={currentScene}
        className="relative w-screen h-screen overflow-hidden bg-[#0e1118]"
      >
        {engineError ? (
          <div className="w-full h-full flex items-center justify-center p-6">
            <div className="pixel-panel max-w-md p-6 text-center space-y-4">
              <h1 className="text-lg font-bold text-rose-400">Renderer Initialization Failed</h1>
              <p className="text-sm text-slate-300">{engineError}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="pixel-btn px-4 py-2 bg-amber-500 text-slate-950 font-bold cursor-pointer"
              >
                Retry
              </button>
            </div>
          </div>
        ) : (
          <>
            <GameContainer onInitError={setEngineError} />
            <GameOverlayShell />
          </>
        )}
      </main>
    </AppErrorBoundary>
  );
}

export default App;
