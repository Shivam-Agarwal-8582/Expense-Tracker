export const LoadingSpinner = ({ fullScreen = false, message = 'Loading...' }) => {
  if (fullScreen) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] dark:bg-[#0B1120] gap-3">
        <div className="w-10 h-10 rounded-full border-[3px] border-primary/20 border-t-primary animate-spin" />
        <p className="text-sm font-medium text-muted dark:text-slate-400">{message}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-14 gap-3">
      <div className="w-8 h-8 rounded-full border-[3px] border-primary/20 border-t-primary animate-spin" />
      <p className="text-sm font-medium text-muted dark:text-slate-400">{message}</p>
    </div>
  );
};
