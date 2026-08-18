import React, { useEffect, useState } from 'react';
import { Ghost, Check, X, ShieldAlert } from 'lucide-react';
import { soundFx } from '../utils/soundEffects';

export default function EncounterRequestModal({
  request, // { senderSocketId, senderProfile }
  onAccept,
  onDecline
}) {
  const [timeLeft, setTimeLeft] = useState(15);

  useEffect(() => {
    soundFx.playMatched();
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          onDecline(); // Auto-decline when timer expires
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-md bg-slate-900 border-2 border-purple-500/60 rounded-3xl p-6 shadow-2xl shadow-purple-950/50 relative overflow-hidden">
        
        {/* Top Progress Bar */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-slate-950">
          <div
            className="bg-gradient-to-r from-purple-500 to-cyan-400 h-full transition-all duration-1000"
            style={{ width: `${(timeLeft / 15) * 100}%` }}
          />
        </div>

        {/* Modal Header */}
        <div className="text-center pt-2 mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-purple-600 to-cyan-500 mx-auto flex items-center justify-center text-4xl mb-3 shadow-lg shadow-purple-500/30 ring-4 ring-purple-400/30 animate-pulse">
            {request.senderProfile?.avatar || '👻'}
          </div>
          <div className="text-xs font-mono text-purple-400 uppercase tracking-widest font-bold mb-1">
            Incoming Anonymous Encounter Request
          </div>
          <h3 className="text-2xl font-bold font-sans text-white">
            {request.senderProfile?.alias || 'Unknown Ghost'}
          </h3>
          <p className="text-slate-400 text-xs font-mono mt-1">
            wants to start a 1-on-1 encrypted session with you.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => {
              soundFx.playClick();
              onDecline();
            }}
            className="py-3.5 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold border border-slate-700 transition-all flex items-center justify-center gap-2 text-sm"
          >
            <X className="w-4 h-4 text-red-400" />
            Decline ({timeLeft}s)
          </button>

          <button
            type="button"
            onClick={() => {
              soundFx.playMatched();
              onAccept();
            }}
            className="py-3.5 px-4 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold font-sans shadow-lg shadow-purple-600/40 transition-all flex items-center justify-center gap-2 text-sm"
          >
            <Check className="w-4 h-4 text-cyan-300" />
            Accept ⚡
          </button>
        </div>

        <div className="mt-4 text-center">
          <span className="text-[10px] font-mono text-slate-500 flex items-center justify-center gap-1">
            <ShieldAlert className="w-3 h-3 text-cyan-400" />
            Zero-Knowledge 256-bit AES-GCM Encrypted
          </span>
        </div>

      </div>
    </div>
  );
}
