'use client';
import { useEffect, useState } from 'react';

interface ThankYouScreenProps {
  firstName: string;
}

export function ThankYouScreen({ firstName }: ThankYouScreenProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 60);
    return () => clearTimeout(t);
  }, []);

  return (
    <div
      className={`flex flex-col items-center justify-center min-h-screen text-center px-8 transition-opacity duration-700 ease-out ${
        visible ? 'opacity-100' : 'opacity-0'
      }`}
    >
      {/* Animated dots */}
      <div className="flex items-center gap-2 mb-14">
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className="w-2.5 h-2.5 rounded-full bg-accent"
            style={{
              animation: `pulse-dot 1.6s ease-in-out ${i * 0.22}s infinite`,
            }}
          />
        ))}
      </div>

      {/* Headline */}
      <h1 className="font-syne font-black text-5xl md:text-7xl lg:text-8xl text-text leading-[1.05] mb-6">
        You&apos;re all set,
        <br />
        <span className="text-accent">{firstName}.</span>
      </h1>

      {/* Subline */}
      <p className="font-space text-lg md:text-xl text-muted max-w-xs leading-relaxed">
        We&apos;ll be in touch shortly.
        <br />
        Keep an eye on your inbox.
      </p>

      {/* Decorative line */}
      <div className="mt-16 w-px h-12 bg-gradient-to-b from-border to-transparent" />
    </div>
  );
}
