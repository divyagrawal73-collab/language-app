interface ProgressBarProps {
  completed: number;
  total: number;
}

export default function ProgressBar({ completed, total }: ProgressBarProps) {
  const percentage = total === 0 ? 0 : Math.max(0, Math.min(100, (completed / total) * 100));

  return (
    <div className="flex w-full flex-col gap-2">
      <p className="text-sm font-medium text-gray-700">
        {completed}/{total} complete
      </p>
      <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
        <div className="h-full bg-green-500 transition-all" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}
