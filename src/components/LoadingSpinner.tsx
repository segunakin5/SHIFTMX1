

interface LoadingSpinnerProps {
  fullscreen?: boolean;
  message?: string;
}

export default function LoadingSpinner({ fullscreen = false, message = 'Loading...' }: LoadingSpinnerProps) {
  const spinner = (
    <div className="flex flex-col items-center gap-4" role="status" aria-label={message}>
      <div className="w-10 h-10 border-4 border-slate-200 border-t-indigo-600 rounded-full animate-spin" />
      <p className="text-xs font-black text-slate-400 uppercase tracking-widest">{message}</p>
    </div>
  );

  if (fullscreen) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        {spinner}
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center p-12">
      {spinner}
    </div>
  );
}
