'use client';
import { useEffect, useState } from 'react';
import type { Question } from '@/lib/questions';

interface ChoiceQuestionProps {
  question: Question;
  stepNumber: number;
  totalSteps: number;
  value: string;
  onSelect: (val: string) => void;
  onBack: () => void;
  canGoBack: boolean;
  direction: 'forward' | 'back';
}

export function ChoiceQuestion({
  question,
  stepNumber,
  totalSteps,
  value,
  onSelect,
  onBack,
  canGoBack,
  direction,
}: ChoiceQuestionProps) {
  const [pending, setPending] = useState(value);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        if (pending) onSelect(pending);
        return;
      }
      if (e.key === 'Escape') {
        onBack();
        return;
      }
      const num = parseInt(e.key);
      const opts = question.options ?? [];
      if (num >= 1 && num <= opts.length) {
        const picked = opts[num - 1];
        setPending(picked);
        setTimeout(() => onSelect(picked), 250);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [pending, question.options, onSelect, onBack]);

  const handleClick = (option: string) => {
    setPending(option);
    setTimeout(() => onSelect(option), 300);
  };

  return (
    <div
      className={`flex flex-col justify-center min-h-screen px-8 md:px-20 lg:px-36 max-w-4xl mx-auto ${direction === 'forward' ? 'animate-slide-up' : 'animate-slide-down'}`}
    >
      {/* Step counter */}
      <div className="mb-8 flex items-center gap-2 font-space text-sm select-none">
        <span className="text-accent font-bold">{stepNumber}</span>
        <span className="text-muted">→</span>
        <span className="text-muted">{totalSteps}</span>
      </div>

      {/* Question */}
      <h1 className="font-syne text-3xl md:text-5xl lg:text-[3.5rem] font-bold text-text leading-[1.15] mb-10 max-w-2xl">
        {question.label}
        <span className="text-accent">*</span>
      </h1>

      {/* Choices */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-2xl">
        {question.options?.map((option, i) => {
          const selected = pending === option;
          return (
            <button
              key={option}
              onClick={() => handleClick(option)}
              className={`
                group flex items-center gap-4 px-5 py-4 rounded-xl border text-left
                transition-all duration-150 active:scale-[0.98]
                ${selected
                  ? 'border-accent bg-accent/10 text-accent shadow-[0_0_0_1px_var(--accent)]'
                  : 'border-border hover:border-text/30 text-text hover:bg-surface'
                }
              `}
            >
              <span
                className={`flex-shrink-0 w-6 h-6 rounded-md border text-xs font-bold flex items-center justify-center transition-colors
                  ${selected ? 'border-accent text-accent' : 'border-border text-muted group-hover:border-text/40'}`}
              >
                {i + 1}
              </span>
              <span className="font-space text-base">{option}</span>
            </button>
          );
        })}
      </div>

      {/* Hint */}
      <p className="mt-5 text-xs font-space text-muted select-none">
        Press 1–{question.options?.length} to select
      </p>

      {canGoBack && (
        <button
          onClick={onBack}
          className="mt-6 self-start text-muted hover:text-text transition-colors text-sm font-space"
        >
          ← Back
        </button>
      )}
    </div>
  );
}
