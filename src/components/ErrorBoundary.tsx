import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Catches JavaScript errors anywhere in its child component tree,
 * logs them, and displays a fallback UI instead of crashing the entire app.
 */
export default class ErrorBoundary extends Component<Props, State> {
  public state: State = { hasError: false, error: null };

  public static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo): void {
    // TODO: Send to error tracking service (e.g., Sentry)
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught:', error, errorInfo);
    }
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  public render(): ReactNode {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;

      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
          <div className="max-w-lg w-full bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
            <div className="p-6 bg-rose-600 text-white">
              <h1 className="text-xl font-black uppercase tracking-tight">Something went wrong</h1>
              <p className="text-sm text-rose-100 mt-1">ShiftMX encountered an unexpected error.</p>
            </div>
            <div className="p-6 space-y-4">
              {import.meta.env.DEV && this.state.error && (
                <pre className="p-4 bg-slate-50 rounded-lg text-xs text-slate-600 overflow-auto max-h-40 border border-slate-200">
                  {this.state.error.message}
                </pre>
              )}
              <p className="text-sm text-slate-500">
                Your data is safe. Try refreshing the page or clicking the button below.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={this.handleReset}
                  className="flex-1 py-3 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 transition-colors"
                >
                  Try Again
                </button>
                <button
                  onClick={() => window.location.reload()}
                  className="flex-1 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-50 transition-colors"
                >
                  Reload Page
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
