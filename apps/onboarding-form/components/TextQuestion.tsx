'use client';
import { useRef, useEffect, useState } from 'react';
import type { Question } from '@/lib/questions';

interface TextQuestionProps {
  question: Question;
  stepNumber: number;
  totalSteps: number;
  value: string;
  onChange: (val: string) => void;
  onAdvance: () => void;
  onBack: () => void;
  canGoBack: boolean;
  direction: 'forward' | 'back';
}

export function TextQuestion({
  question,
  stepNumber,
  totalSteps,
  value,
  onChange,
  onAdvance,
  onBack,
  canGoBack,
  direction,
}: TextQuestionProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [shake, setShake] = useState(false);
  const [hint, setHint] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 80);
    return () => clearTimeout(timer);
  }, []);

  const handleAdvance = () => {
    if (!question.optional && !value.trim()) {
      setShake(true);
      setHint('This field is required');
      setTimeout(() => setShake(false), 400);
      return;
    }
    setHint('');
    onAdvance();
  };

  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdvance();
    }
    if (e.key === 'Escape') onBack();
  };

  const isLast = stepNumber === totalSteps;

  return (
    <div
      className={`flex flex-col justify-center min-h-screen px-8 md:px-20 lg:px-36 max-w-4xl mx-auto ${direction === 'forward' ? 'animate-slide-up' : 'animate-slide-down'}`}
      onKeyDown={handleKey}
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
        {!question.optional && <span className="text-accent">*</span>}
      </h1>

      {/* Input */}
      <div
        className={`relative max-w-2xl border-b-2 transition-colors duration-200 ${
          hint ? 'border-error' : 'border-border focus-within:border-accent'
        } ${shake ? 'animate-shake' : ''}`}
      >
        <input
          ref={inputRef}
          type={question.type === 'tel' ? 'tel' : 'text'}
          value={value}
          onChange={e => onChange(e.target.value)}
          placeholder={question.placeholder}
          className="w-full py-4 text-2xl md:text-3xl font-space font-medium text-text placeholder:text-muted caret-accent"
        />
      </div>

      {/* Hint / error */}
      {hint && (
        <p className="mt-3 font-space text-sm text-error animate-fade-in">{hint}</p>
      )}

      {/* Actions */}
      <div className="mt-10 flex items-center gap-4 flex-wrap">
        <button
          onClick={handleAdvance}
          className="flex items-center gap-2 px-6 py-3 bg-accent text-bg font-space font-semibold text-sm rounded-lg hover:opacity-90 active:scale-95 transition-all"
        >
          <span>{isLast ? 'Review answers' : 'OK'}</span>
          <span className="opacity-60 text-xs">↵</span>
        </button>

        {canGoBack && (
          <button
            onClick={onBack}
            className="text-muted hover:text-text transition-colors text-sm font-space"
          >
            ← Back
          </button>
        )}

        {question.optional && (
          <button
            onClick={onAdvance}
            className="ml-auto text-muted hover:text-text transition-colors text-sm font-space"
          >
            Skip →
          </button>
        )}
      </div>
    </div>
  );
}
