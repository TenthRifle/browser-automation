'use client';
import { questions } from '@/lib/questions';

interface SummaryScreenProps {
  answers: Record<string, string>;
  onEdit: (stepIndex: number) => void;
  onSubmit: () => void;
}

export function SummaryScreen({ answers, onEdit, onSubmit }: SummaryScreenProps) {
  const firstName = answers.firstName || '';

  return (
    <div className="min-h-screen px-8 md:px-20 lg:px-36 py-20 animate-fade-in">
      <div className="max-w-2xl">
        {/* Header */}
        <div className="mb-12">
          <p className="font-space text-xs text-accent font-bold uppercase tracking-[0.2em] mb-4">
            Almost there
          </p>
          <h1 className="font-syne text-4xl md:text-5xl font-black text-text leading-tight mb-3">
            Here's what<br />we got.
          </h1>
          <p className="font-space text-muted">
            Review your answers — click any row to edit.
          </p>
        </div>

        {/* Answers */}
        <div className="rounded-2xl border border-border overflow-hidden">
          {questions.map((q, i) => {
            const answer = answers[q.id];
            if (!answer) return null;
            const label = q.label.replace('{firstName}', firstName);
            return (
              <button
                key={q.id}
                onClick={() => onEdit(i)}
                className="w-full flex items-start justify-between gap-6 px-5 py-4 border-b border-border last:border-0 hover:bg-surface transition-colors group text-left"
              >
                <div className="flex-1 min-w-0">
                  <p className="font-space text-[11px] text-muted uppercase tracking-widest mb-1">
                    Q{i + 1}
                  </p>
                  <p className="font-space text-sm text-text/50 mb-1 line-clamp-1">{label}</p>
                  <p className="font-space font-medium text-text truncate">{answer}</p>
                </div>
                <span className="opacity-0 group-hover:opacity-100 transition-opacity text-xs font-space text-accent pt-1 flex-shrink-0">
                  Edit
                </span>
              </button>
            );
          })}
        </div>

        {/* Submit */}
        <div className="mt-10 flex items-center gap-5">
          <button
            onClick={onSubmit}
            className="px-8 py-4 bg-accent text-bg font-syne font-black text-base rounded-xl hover:opacity-90 active:scale-95 transition-all"
          >
            Submit →
          </button>
          <p className="font-space text-sm text-muted">Looks good? Lock it in.</p>
        </div>
      </div>
    </div>
  );
}
