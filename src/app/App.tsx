import { Component, type ErrorInfo, type ReactNode, useState } from 'react';
import { GameContainer } from './GameContainer';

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

export function App() {
  const [engineError, setEngineError] = useState<string | null>(null);

  return (
    <AppErrorBoundary>
      <main className="relative w-screen h-screen overflow-hidden bg-[#0e1118]">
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
          <GameContainer onInitError={setEngineError} />
        )}
      </main>
    </AppErrorBoundary>
  );
}

export default App;
