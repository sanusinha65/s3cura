"use client";

export type ViewMode = "split" | "graph" | "chat";

interface ViewToggleProps {
  mode: ViewMode;
  onChange: (mode: ViewMode) => void;
}

const OPTIONS: { value: ViewMode; label: string; icon: React.ReactNode }[] = [
  {
    value: "split",
    label: "Split",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" />
        <path d="M14 4v16" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    value: "graph",
    label: "Graph",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <circle cx="6" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="17" cy="6" r="2.5" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="17" cy="18" r="2.5" stroke="currentColor" strokeWidth="1.8" />
        <path d="M8.2 11l6.6-3.6M8.2 13l6.6 3.6" stroke="currentColor" strokeWidth="1.8" />
      </svg>
    ),
  },
  {
    value: "chat",
    label: "Chat",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
        <path
          d="M4 5a1 1 0 011-1h14a1 1 0 011 1v9a1 1 0 01-1 1H8l-4 4V5z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    ),
  },
];

export default function ViewToggle({ mode, onChange }: ViewToggleProps) {
  return (
    <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 shadow-sm">
      {OPTIONS.map((opt) => {
        const active = mode === opt.value;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            type="button"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
              active
                ? "bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900"
                : "text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
            }`}
            aria-pressed={active}
          >
            {opt.icon}
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
