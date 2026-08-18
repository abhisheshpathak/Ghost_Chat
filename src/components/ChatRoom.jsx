import React, { useState, useEffect, useRef } from 'react';
import { 
  Send, Image as ImageIcon, Mic, Flame, Copy, Check, 
  Flame as VaporizeIcon, SkipForward, ArrowLeft, Eye, Play, Pause, Smile, Lock, Users, UserX
} from 'lucide-react';
import { soundFx } from '../utils/soundEffects';

const EMOJI_LIST = ['👻', '🔥', '💀', '👀', '⚡', '💣', '🕵️', '👽', '👾', '✨', '💬', '🔒', '👍', '❤️', '😱'];

export default function ChatRoom({
  mode, // 'random' | 'squad' | 'secret'
  roomId,
  roomName,
  passcode,
  partner,
  squadMembers = [],
  myProfile,
  memberCount,
  onSendMessage,
  onSendTyping,
  onSkipPartner,
  onLeaveRoom,
  onVaporizePanic,
  messages,
  partnerTyping,
  partnerStatus,
  squadDurationSec = 180
}) {
  const [inputText, setInputText] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [burnTimer, setBurnTimer] = useState(0);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [revealedImages, setRevealedImages] = useState({});
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  
  const [squadTimeLeft, setSquadTimeLeft] = useState(squadDurationSec);

  const messagesEndRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const audioStreamRef = useRef(null);
  const audioChunksRef = useRef([]);
  const recordingTimerRef = useRef(null);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const activeIntervalsRef = useRef([]);

  // Auto Scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, partnerTyping]);

  // Master Squad Timer
  useEffect(() => {
    if (mode !== 'squad') return;

    setSquadTimeLeft(squadDurationSec);
    const interval = setInterval(() => {
      setSquadTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [mode, squadDurationSec]);

  // Cleanup timers & audio recording on unmount
  useEffect(() => {
    return () => {
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      activeIntervalsRef.current.forEach(clearInterval);
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  const handleInputChange = (e) => {
    setInputText(e.target.value);
    onSendTyping(true);

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      onSendTyping(false);
    }, 1500);
  };

  const handleSendText = (e) => {
    e?.preventDefault();
    if (!inputText.trim()) return;

    soundFx.playSend();
    onSendMessage({
      text: inputText.trim(),
      burnTimer
    });

    setInputText('');
    onSendTyping(false);
  };

  const toggleRevealImage = (msgId) => {
    if (revealedImages[msgId]) return;

    soundFx.playClick();
    setRevealedImages(prev => ({ ...prev, [msgId]: 5 }));

    const timer = setInterval(() => {
      setRevealedImages(prev => {
        const current = prev[msgId];
        if (current <= 1) {
          clearInterval(timer);
          return { ...prev, [msgId]: 'EXPIRED' };
        }
        return { ...prev, [msgId]: current - 1 };
      });
    }, 1000);

    activeIntervalsRef.current.push(timer);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      alert('Image size limit is 5MB for ephemeral transmission.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      soundFx.playSend();
      onSendMessage({
        mediaUrl: reader.result,
        mediaType: 'image',
        burnTimer: burnTimer || 10
      });
    };
    reader.readAsDataURL(file);
    e.target.value = null;
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioStreamRef.current = stream;
      mediaRecorderRef.current = new MediaRecorder(stream);
      audioChunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorderRef.current.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onloadend = () => {
          soundFx.playSend();
          onSendMessage({
            voiceNote: reader.result,
            burnTimer
          });
        };
        reader.readAsDataURL(audioBlob);
        stream.getTracks().forEach(track => track.stop());
        audioStreamRef.current = null;
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      setRecordingTime(0);

      recordingTimerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);
    } catch (err) {
      alert('Microphone access denied or unavailable.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
    }
  };

  const formatMinSec = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const leftCount = squadMembers.filter(m => m.status === 'left').length;

  return (
    <div className="relative z-10 h-[100dvh] w-full max-w-5xl mx-auto flex flex-col p-1.5 sm:p-4 overflow-hidden">
      
      {/* 4-PARTY SQUAD MASTER COUNTDOWN BAR */}
      {mode === 'squad' && (
        <div className="w-full bg-slate-900/90 border border-pink-500/40 rounded-xl sm:rounded-2xl p-2 mb-1.5 backdrop-blur-xl shadow-lg flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] sm:text-xs font-mono text-pink-300 font-bold truncate">
            <Flame className="w-3.5 h-3.5 text-pink-400 animate-bounce flex-shrink-0" />
            <span className="truncate">Auto-Vaporize:</span>
          </div>
          <div className="flex items-center gap-2 flex-1 max-w-xs">
            <div className="w-full bg-slate-950 rounded-full h-1.5 sm:h-2 overflow-hidden border border-pink-500/30">
              <div 
                className="bg-gradient-to-r from-pink-500 to-purple-500 h-full transition-all duration-1000"
                style={{ width: `${(squadTimeLeft / squadDurationSec) * 100}%` }}
              />
            </div>
            <span className="text-[11px] sm:text-xs font-mono text-pink-400 font-bold tracking-wider flex-shrink-0">
              {formatMinSec(squadTimeLeft)}
            </span>
          </div>
        </div>
      )}

      {/* HEADER BAR (MOBILE OPTIMIZED) */}
      <header className="flex items-center justify-between gap-2 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-900/90 border border-slate-800 backdrop-blur-xl shadow-xl mb-2 flex-shrink-0">
        
        {/* Left Header */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
          <button
            onClick={() => {
              soundFx.playClick();
              onLeaveRoom();
            }}
            className="p-1.5 sm:p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors flex-shrink-0"
            title="Leave Encounter"
          >
            <ArrowLeft className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            {mode === 'squad' ? (
              <div className="flex -space-x-1.5 overflow-hidden flex-shrink-0">
                {squadMembers.map((m, idx) => {
                  const hasLeft = m.status === 'left';
                  return (
                    <div
                      key={idx}
                      className={`relative inline-block h-7 w-7 sm:h-9 sm:w-9 rounded-lg sm:rounded-xl ring-1 sm:ring-2 ${
                        hasLeft
                          ? 'ring-red-500/60 bg-red-950/40 opacity-40 grayscale'
                          : 'ring-purple-500/50 bg-slate-800'
                      } flex items-center justify-center text-sm sm:text-lg shadow-md`}
                      title={`${m.alias} ${hasLeft ? '(Vanished)' : '(Active)'}`}
                    >
                      {m.avatar}
                      {hasLeft && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-lg sm:rounded-xl">
                          <UserX className="w-3 h-3 text-red-400" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-purple-600 to-cyan-500 flex-shrink-0 flex items-center justify-center text-base sm:text-xl shadow-md">
                {partner?.avatar || '👻'}
              </div>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="font-bold font-sans text-white text-xs sm:text-base truncate">
                  {mode === 'squad'
                    ? `Phantom Circle`
                    : mode === 'secret'
                    ? (roomName || `Secret Room`)
                    : partner?.alias || 'Stranger'}
                </span>
                <span className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full flex-shrink-0 ${partnerStatus === 'active' ? 'bg-cyan-400 animate-pulse' : 'bg-red-500'}`} />
              </div>
              
              <div className="text-[10px] sm:text-xs font-mono text-slate-400 truncate">
                {partnerTyping ? (
                  <span className="text-purple-400 animate-pulse font-semibold">Typing...</span>
                ) : partnerStatus === 'left' ? (
                  <span className="text-slate-500">Member left</span>
                ) : (
                  <span className="truncate">
                    {mode === 'squad'
                      ? leftCount > 0
                        ? `${memberCount} Ghosts (${leftCount} Vanished)`
                        : `4 Encrypted Ghosts`
                      : mode === 'secret'
                      ? `Code: ${roomId}`
                      : 'Encrypted'}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Header Tools */}
        <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
          
          {mode === 'secret' && (
            <button
              onClick={() => {
                soundFx.playClick();
                const inviteText = `Join Ghost Room "${roomName}"\nCode: ${roomId}\nPIN: ${passcode}`;
                navigator.clipboard.writeText(inviteText);
                setCopiedCode(true);
                setTimeout(() => setCopiedCode(false), 2000);
              }}
              className="p-1.5 sm:px-3 sm:py-1.5 rounded-xl bg-cyan-950/60 text-cyan-300 text-[11px] font-mono border border-cyan-500/40 flex items-center gap-1"
              title="Copy Invite"
            >
              {copiedCode ? <Check className="w-3.5 h-3.5 text-cyan-400" /> : <Copy className="w-3.5 h-3.5" />}
              <span className="hidden sm:inline">{copiedCode ? 'COPIED' : `Code: ${roomId}`}</span>
            </button>
          )}

          <div className="flex items-center gap-1 p-1 sm:px-2.5 sm:py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/60 text-[11px] font-mono text-slate-300">
            <Flame className={`w-3.5 h-3.5 ${burnTimer > 0 ? 'text-pink-500 animate-pulse' : 'text-slate-500'}`} />
            <select
              value={burnTimer}
              onChange={(e) => setBurnTimer(Number(e.target.value))}
              className="bg-transparent text-slate-200 focus:outline-none text-[11px] cursor-pointer"
            >
              <option value={0} className="bg-slate-900">Off</option>
              <option value={10} className="bg-slate-900">10s</option>
              <option value={30} className="bg-slate-900">30s</option>
              <option value={60} className="bg-slate-900">1m</option>
            </select>
          </div>

          {mode === 'random' && (
            <button
              onClick={() => {
                soundFx.playClick();
                onSkipPartner();
              }}
              className="p-1.5 sm:px-3 sm:py-2 rounded-xl bg-purple-600/30 text-purple-300 font-mono text-xs font-bold border border-purple-500/40 flex items-center gap-1"
              title="Next Stranger"
            >
              <SkipForward className="w-4 h-4" />
              <span className="hidden sm:inline">Next</span>
            </button>
          )}

          <button
            onClick={() => {
              if (window.confirm('VAPORIZE ENCOUNTER? Wipes all data and destroys room!')) {
                soundFx.playVaporize();
                onVaporizePanic();
              }
            }}
            className="p-1.5 sm:p-2.5 rounded-xl bg-red-500/20 text-red-400 border border-red-500/50"
            title="PANIC VAPORIZE"
          >
            <VaporizeIcon className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>
      </header>

      {/* MESSAGES FEED (MOBILE SCROLLABLE) */}
      <div className="flex-1 overflow-y-auto p-3 sm:p-4 rounded-2xl sm:rounded-3xl bg-slate-950/70 border border-slate-800/80 backdrop-blur-xl shadow-2xl space-y-3 mb-2 custom-scrollbar">
        
        <div className="text-center my-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-[10px] sm:text-xs font-mono text-slate-500">
            <Lock className="w-3 h-3 text-purple-400" />
            {mode === 'squad' ? '4-Ghost Ephemeral Squad Active.' : 'End-to-End Ghost Session Active.'}
          </span>
        </div>

        {messages.map((msg) => {
          if (msg.isSystem) {
            return (
              <div key={msg.id} className="flex justify-center my-1.5">
                <div className="px-3 py-1 rounded-full bg-red-950/60 border border-red-500/40 text-[11px] font-mono text-red-300 shadow-md flex items-center gap-1.5 animate-pulse text-center">
                  <span>{msg.text}</span>
                </div>
              </div>
            );
          }

          const isMine = msg.senderId === myProfile.socketId;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isMine ? 'items-end' : 'items-start'} group`}
            >
              <div className="text-[9px] sm:text-[10px] font-mono text-slate-500 mb-0.5 px-1">
                <span>{isMine ? 'You' : msg.senderProfile?.alias || 'Ghost'}</span>
              </div>

              <div
                className={`relative max-w-[90%] sm:max-w-md p-3 rounded-2xl shadow-lg font-sans text-xs sm:text-base leading-relaxed ${
                  isMine
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-br-none'
                    : 'bg-slate-900 border border-slate-800 text-slate-100 rounded-bl-none'
                }`}
              >
                {msg.burnTimer > 0 && (
                  <BurnCountdownBadge burnTimer={msg.burnTimer} timestamp={msg.timestamp} />
                )}

                {msg.text && (
                  <p className="whitespace-pre-wrap break-words">{msg.text}</p>
                )}

                {msg.mediaUrl && msg.mediaType === 'image' && (
                  <div className="relative mt-2 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 max-w-xs">
                    {revealedImages[msg.id] === 'EXPIRED' ? (
                      <div className="p-6 text-center bg-slate-950 text-slate-500 font-mono text-[11px] flex flex-col items-center gap-1.5">
                        <Flame className="w-5 h-5 text-pink-500 animate-pulse" />
                        <span>IMAGE BURNED INTO ASHES</span>
                      </div>
                    ) : revealedImages[msg.id] > 0 ? (
                      <div className="relative">
                        <img src={msg.mediaUrl} alt="Ephemeral Attachment" className="w-full h-auto object-cover" />
                        <div className="absolute top-2 right-2 px-2 py-0.5 rounded-full bg-black/80 text-pink-400 font-mono text-[10px] flex items-center gap-1">
                          <Flame className="w-3 h-3" />
                          <span>{revealedImages[msg.id]}s</span>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => toggleRevealImage(msg.id)}
                        className="w-full p-6 bg-slate-900/90 hover:bg-slate-800 transition-colors flex flex-col items-center justify-center gap-2 text-cyan-400"
                      >
                        <Eye className="w-6 h-6" />
                        <span className="font-mono text-[11px] font-bold text-slate-200">
                          TAP TO REVEAL (5s Self-Destruct)
                        </span>
                      </button>
                    )}
                  </div>
                )}

                {msg.voiceNote && (
                  <div className="flex items-center gap-2.5 mt-1 p-1.5 rounded-xl bg-black/30 border border-white/10">
                    <AudioPlayer src={msg.voiceNote} />
                    <span className="text-[11px] font-mono text-slate-300">Voice Note</span>
                  </div>
                )}

              </div>
            </div>
          );
        })}

        {partnerTyping && (
          <div className="flex items-center gap-2 text-slate-500 font-mono text-xs pl-2">
            <div className="flex gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce" />
              <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce [animation-delay:0.2s]" />
              <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-bounce [animation-delay:0.4s]" />
            </div>
            <span>Ghost is typing...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* INPUT PANEL (MOBILE OPTIMIZED) */}
      <footer className="relative rounded-2xl bg-slate-900/95 border border-slate-800 backdrop-blur-xl p-2 sm:p-3 shadow-xl flex-shrink-0">
        {showEmojiPicker && (
          <div className="absolute bottom-full left-2 mb-2 p-2 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl flex flex-wrap gap-1.5 max-w-[260px] z-50">
            {EMOJI_LIST.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  setInputText(prev => prev + emoji);
                  setShowEmojiPicker(false);
                }}
                className="text-xl p-1 rounded-lg hover:bg-slate-800"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {isRecording && (
          <div className="flex items-center justify-between px-3 py-1.5 bg-red-500/20 border border-red-500/40 rounded-xl mb-2">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
              <span className="font-mono text-xs text-red-300 font-bold">
                Recording ({recordingTime}s)...
              </span>
            </div>
            <button
              onClick={stopRecording}
              className="px-3 py-1 rounded-lg bg-red-500 text-white font-mono text-[11px] font-bold"
            >
              Send Voice
            </button>
          </div>
        )}

        <form onSubmit={handleSendText} className="flex items-center gap-1.5 sm:gap-2">
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            onChange={handleFileSelect}
            className="hidden"
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-2 sm:p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-cyan-400 transition-colors flex-shrink-0"
            title="Attach Ephemeral Image"
          >
            <ImageIcon className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <button
            type="button"
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            className="p-2 sm:p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-yellow-400 transition-colors flex-shrink-0"
            title="Emoji drawer"
          >
            <Smile className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <input
            type="text"
            placeholder={partnerStatus !== 'active' ? 'Encounter ended...' : 'Type a message...'}
            disabled={partnerStatus !== 'active'}
            value={inputText}
            onChange={handleInputChange}
            className="flex-1 min-w-0 px-3 py-2 sm:px-4 sm:py-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-sans text-xs sm:text-base placeholder:text-slate-600 focus:outline-none focus:border-purple-500 transition-colors disabled:opacity-50"
          />

          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            className={`p-2 sm:p-3 rounded-xl flex-shrink-0 transition-colors ${
              isRecording
                ? 'bg-red-500 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-pink-400'
            }`}
            title="Hold to Record Voice Note"
          >
            <Mic className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <button
            type="submit"
            disabled={!inputText.trim() || partnerStatus !== 'active'}
            className="p-2 sm:p-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white flex-shrink-0 disabled:opacity-40"
          >
            <Send className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </form>
      </footer>

    </div>
  );
}

function BurnCountdownBadge({ burnTimer, timestamp }) {
  const [remaining, setRemaining] = useState(burnTimer);

  useEffect(() => {
    const elapsed = Math.floor((Date.now() - timestamp) / 1000);
    const left = Math.max(0, burnTimer - elapsed);
    setRemaining(left);

    const interval = setInterval(() => {
      const currentLeft = Math.max(0, burnTimer - Math.floor((Date.now() - timestamp) / 1000));
      setRemaining(currentLeft);
      if (currentLeft <= 0) clearInterval(interval);
    }, 1000);

    return () => clearInterval(interval);
  }, [burnTimer, timestamp]);

  if (remaining <= 0) return null;

  return (
    <div className="flex items-center gap-1 text-[9px] sm:text-[10px] font-mono text-pink-300 bg-pink-950/60 border border-pink-500/30 px-2 py-0.5 rounded-full mb-1 w-max">
      <Flame className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-pink-400 animate-pulse" />
      <span>Burn: {remaining}s</span>
    </div>
  );
}

function AudioPlayer({ src }) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef(new Audio(src));

  const togglePlay = () => {
    if (playing) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setPlaying(!playing);
  };

  useEffect(() => {
    const audio = audioRef.current;
    const handleEnded = () => setPlaying(false);
    audio.addEventListener('ended', handleEnded);
    return () => audio.removeEventListener('ended', handleEnded);
  }, []);

  return (
    <button
      type="button"
      onClick={togglePlay}
      className="p-1.5 rounded-lg bg-purple-500/20 hover:bg-purple-500/40 text-purple-300"
    >
      {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
    </button>
  );
}
