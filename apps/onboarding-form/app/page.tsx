'use client';
import { useState, useCallback } from 'react';
import { questions } from '@/lib/questions';
import { ProgressBar } from '@/components/ProgressBar';
import { TextQuestion } from '@/components/TextQuestion';
import { ChoiceQuestion } from '@/components/ChoiceQuestion';
import { SummaryScreen } from '@/components/SummaryScreen';
import { ThankYouScreen } from '@/components/ThankYouScreen';

type Phase = 'form' | 'summary' | 'done';

export default function Home() {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<Phase>('form');
  const [direction, setDirection] = useState<'forward' | 'back'>('forward');
  const [animKey, setAnimKey] = useState(0);

  const currentQ = questions[step];

  const interpolate = (label: string) =>
    label.replace('{firstName}', answers.firstName ?? '');

  const advance = useCallback(() => {
    setDirection('forward');
    setAnimKey(k => k + 1);
    if (step < questions.length - 1) {
      setStep(s => s + 1);
    } else {
      setPhase('summary');
    }
  }, [step]);

  const goBack = useCallback(() => {
    if (phase === 'summary') {
      setPhase('form');
      setDirection('back');
      setAnimKey(k => k + 1);
      return;
    }
    if (step > 0) {
      setDirection('back');
      setAnimKey(k => k + 1);
      setStep(s => s - 1);
    }
  }, [phase, step]);

  const setAnswer = useCallback(
    (val: string) => {
      setAnswers(prev => ({ ...prev, [currentQ.id]: val }));
    },
    [currentQ.id],
  );

  const handleChoiceSelect = useCallback(
    (val: string) => {
      setAnswers(prev => ({ ...prev, [currentQ.id]: val }));
      advance();
    },
    [currentQ.id, advance],
  );

  const handleEdit = useCallback((stepIndex: number) => {
    setPhase('form');
    setDirection('back');
    setAnimKey(k => k + 1);
    setStep(stepIndex);
  }, []);

  if (phase === 'done') {
    return <ThankYouScreen firstName={answers.firstName ?? 'there'} />;
  }

  if (phase === 'summary') {
    return (
      <>
        <ProgressBar current={questions.length - 1} total={questions.length} />
        <SummaryScreen
          answers={answers}
          onEdit={handleEdit}
          onSubmit={() => setPhase('done')}
        />
      </>
    );
  }

  const displayQ = { ...currentQ, label: interpolate(currentQ.label) };

  return (
    <>
      <ProgressBar current={step} total={questions.length} />
      {currentQ.type === 'choice' ? (
        <ChoiceQuestion
          key={animKey}
          question={displayQ}
          stepNumber={step + 1}
          totalSteps={questions.length}
          value={answers[currentQ.id] ?? ''}
          onSelect={handleChoiceSelect}
          onBack={goBack}
          canGoBack={step > 0}
          direction={direction}
        />
      ) : (
        <TextQuestion
          key={animKey}
          question={displayQ}
          stepNumber={step + 1}
          totalSteps={questions.length}
          value={answers[currentQ.id] ?? ''}
          onChange={setAnswer}
          onAdvance={advance}
          onBack={goBack}
          canGoBack={step > 0}
          direction={direction}
        />
      )}
    </>
  );
}
