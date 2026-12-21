import { useEffect, useState } from 'react';
import { BookOpen, GraduationCap, Sparkles } from 'lucide-react';

interface SplashScreenProps {
  onFinish?: () => void;
  minDurationMs?: number;
}

export function SplashScreen({ onFinish, minDurationMs = 1800 }: SplashScreenProps) {
  const [progress, setProgress] = useState(15);

  useEffect(() => {
    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(timer);
          return 100;
        }
        return prev + 17;
      });
    }, minDurationMs / 6);

    const finishTimeout = setTimeout(() => {
      if (onFinish) onFinish();
    }, minDurationMs);

    return () => {
      clearInterval(timer);
      clearTimeout(finishTimeout);
    };
  }, [minDurationMs, onFinish]);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between px-6 py-12 select-none"
      style={{ backgroundColor: '#0C2854' }}
      role="status"
      aria-label="Loading ClassWise Attendance System"
    >
      <div className="flex-1 flex flex-col items-center justify-center text-center max-w-sm">
        {/* Cap and Open Book Artwork */}
        <div className="relative mb-6">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-tr from-[#1455A5] to-[#0875DF] flex items-center justify-center text-white shadow-2xl ring-4 ring-[#0875DF]/30">
            <div className="relative">
              <BookOpen className="w-11 h-11 text-white" strokeWidth={2.2} />
              <GraduationCap
                className="w-7 h-7 text-[#FFD45A] absolute -top-3.5 -right-3 drop-shadow-md"
                strokeWidth={2.2}
              />
            </div>
          </div>
          <div className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-[#20B45A] border-2 border-[#0C2854] flex items-center justify-center text-white">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
        </div>

        {/* Brand Name & Tagline */}
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          ClassWise
        </h1>
        <div className="w-12 h-1 bg-[#0875DF] rounded-full my-3" />
        <p className="text-sm font-medium text-[#E7F1FC] tracking-wide">
          Better Attendance. Brighter Future.
        </p>

        <p className="text-xs text-[#A0AEC0] mt-3 max-w-xs leading-relaxed">
          Smart Student Attendance Register for Schools, Colleges &amp; Institutes
        </p>
      </div>

      {/* Loading Progress Bar & Status */}
      <div className="w-full max-w-xs space-y-2 text-center">
        <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#0875DF] via-[#20B45A] to-[#FFD45A] rounded-full transition-all duration-300 ease-out"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-[11px] font-mono tracking-wider text-[#DCE8F5]/80 uppercase">
          Initializing Institutional Register...
        </p>
      </div>
    </div>
  );
}
