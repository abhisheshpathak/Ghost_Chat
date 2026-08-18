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
    <div className="relative z-10 h-screen w-full max-w-5xl mx-auto flex flex-col p-2 sm:p-4">
      
      {/* 4-PARTY SQUAD MASTER COUNTDOWN BAR */}
      {mode === 'squad' && (
        <div className="w-full bg-slate-900/90 border border-pink-500/40 rounded-2xl p-2.5 mb-2 backdrop-blur-xl shadow-lg flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-mono text-pink-300 font-bold">
            <Flame className="w-4 h-4 text-pink-400 animate-bounce" />
            <span>4-Ghost Phantom Circle Auto-Vaporize:</span>
          </div>
          <div className="flex items-center gap-3 flex-1 max-w-xs">
            <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-pink-500/30">
              <div 
                className="bg-gradient-to-r from-pink-500 to-purple-500 h-full transition-all duration-1000"
                style={{ width: `${(squadTimeLeft / squadDurationSec) * 100}%` }}
              />
            </div>
            <span className="text-xs font-mono text-pink-400 font-bold tracking-wider">
              {formatMinSec(squadTimeLeft)}
            </span>
          </div>
        </div>
      )}

      {/* HEADER BAR */}
      <header className="flex items-center justify-between gap-2 p-3 sm:p-4 rounded-2xl bg-slate-900/90 border border-slate-800 backdrop-blur-xl shadow-xl mb-3">
        
        {/* Left Header */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              soundFx.playClick();
              onLeaveRoom();
            }}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            title="Leave Encounter"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3">
            {mode === 'squad' ? (
              <div className="flex -space-x-2 overflow-hidden">
                {squadMembers.map((m, idx) => {
                  const hasLeft = m.status === 'left';
                  return (
                    <div
                      key={idx}
                      className={`relative inline-block h-9 w-9 rounded-xl ring-2 ${
                        hasLeft
                          ? 'ring-red-500/60 bg-red-950/40 opacity-40 grayscale'
                          : 'ring-purple-500/50 bg-slate-800'
                      } flex items-center justify-center text-lg shadow-md transition-all duration-500`}
                      title={`${m.alias} ${hasLeft ? '(Vanished)' : '(Active)'}`}
                    >
                      {m.avatar}
                      {hasLeft && (
                        <div className="absolute inset-0 flex items-center justify-center bg-black/60 rounded-xl">
                          <UserX className="w-4 h-4 text-red-400" />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-purple-600 to-cyan-500 flex items-center justify-center text-xl shadow-md">
                {partner?.avatar || '👻'}
              </div>
            )}

            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold font-sans text-white text-sm sm:text-base">
                  {mode === 'squad'
                    ? `4-Ghost Phantom Circle`
                    : mode === 'secret'
                    ? (roomName || `Secret Room (${memberCount}/4)`)
                    : partner?.alias || 'Anonymous Stranger'}
                </span>
                <span className={`w-2.5 h-2.5 rounded-full ${partnerStatus === 'active' ? 'bg-cyan-400 animate-pulse' : 'bg-red-500'}`} />
              </div>
              
              <div className="text-xs font-mono text-slate-400">
                {partnerTyping ? (
                  <span className="text-purple-400 animate-pulse font-semibold">Ghost is typing...</span>
                ) : partnerStatus === 'left' ? (
                  <span className="text-slate-500">Member left encounter</span>
                ) : (
                  <span>
                    {mode === 'squad'
                      ? leftCount > 0
                        ? `${memberCount} Encrypted Participants (${leftCount} Vanished)`
                        : `4 Encrypted Participants`
                      : mode === 'secret'
                      ? `Code: ${roomId} | PIN: ${passcode || 'None'}`
                      : 'Real-time Encrypted'}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Header Tools */}
        <div className="flex items-center gap-2 sm:gap-3">
          
          {mode === 'secret' && (
            <button
              onClick={() => {
                soundFx.playClick();
                const inviteText = `Join Ghost Room "${roomName}"\nCode: ${roomId}\nPIN: ${passcode}`;
                navigator.clipboard.writeText(inviteText);
                setCopiedCode(true);
                setTimeout(() => setCopiedCode(false), 2000);
              }}
              className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-cyan-950/60 hover:bg-cyan-900/80 text-cyan-300 text-xs font-mono border border-cyan-500/40 transition-all shadow-sm"
              title="Copy Code & PIN Invite"
            >
              {copiedCode ? <Check className="w-4 h-4 text-cyan-400" /> : <Copy className="w-4 h-4" />}
              <span>{copiedCode ? 'INVITE COPIED' : `Code: ${roomId}`}</span>
            </button>
          )}

          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-purple-950/40 border border-purple-500/40 text-xs font-mono text-purple-300 shadow-sm" title="256-Bit AES-GCM Client-Side E2E Encryption Active">
            <Lock className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-[11px] font-bold">AES-256 E2EE</span>
          </div>

          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/60 text-xs font-mono text-slate-300">
            <Flame className={`w-4 h-4 ${burnTimer > 0 ? 'text-pink-500 animate-pulse' : 'text-slate-500'}`} />
            <select
              value={burnTimer}
              onChange={(e) => setBurnTimer(Number(e.target.value))}
              className="bg-transparent text-slate-200 focus:outline-none cursor-pointer"
            >
              <option value={0} className="bg-slate-900">Burn: Off</option>
              <option value={10} className="bg-slate-900">Burn: 10s</option>
              <option value={30} className="bg-slate-900">Burn: 30s</option>
              <option value={60} className="bg-slate-900">Burn: 1m</option>
            </select>
          </div>

          {mode === 'random' && (
            <button
              onClick={() => {
                soundFx.playClick();
                onSkipPartner();
              }}
              className="px-3 py-2 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 text-purple-300 font-mono text-xs font-bold border border-purple-500/40 transition-all flex items-center gap-1.5"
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
            className="p-2.5 rounded-xl bg-red-500/20 hover:bg-red-500/40 text-red-400 border border-red-500/50 transition-all shadow-lg shadow-red-500/20 group/panic"
            title="PANIC VAPORIZE BUTTON"
          >
            <VaporizeIcon className="w-5 h-5 group-hover/panic:rotate-45 transition-transform" />
          </button>
        </div>
      </header>

      {/* MESSAGES FEED */}
      <div className="flex-1 overflow-y-auto p-4 rounded-3xl bg-slate-950/70 border border-slate-800/80 backdrop-blur-xl shadow-2xl space-y-4 mb-3 custom-scrollbar">
        
        <div className="text-center my-4">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs font-mono text-slate-500">
            <Lock className="w-3.5 h-3.5 text-purple-400" />
            {mode === 'squad' ? '4-Ghost Ephemeral Phantom Session Active. Zero Persistence.' : 'End-to-End Ghost Session Active. Zero Persistence.'}
          </span>
        </div>

        {messages.map((msg) => {
          if (msg.isSystem) {
            return (
              <div key={msg.id} className="flex justify-center my-2">
                <div className="px-4 py-1.5 rounded-full bg-red-950/60 border border-red-500/40 text-xs font-mono text-red-300 backdrop-blur-md shadow-lg flex items-center gap-2 animate-pulse">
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
              <div className="text-[10px] font-mono text-slate-500 mb-1 px-1 flex items-center gap-1">
                <span>{isMine ? 'You' : msg.senderProfile?.alias || 'Ghost'}</span>
              </div>

              <div
                className={`relative max-w-[85%] sm:max-w-md p-3.5 rounded-2xl shadow-lg font-sans text-sm sm:text-base leading-relaxed ${
                  isMine
                    ? 'bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-br-none shadow-purple-900/20'
                    : 'bg-slate-900 border border-slate-800 text-slate-100 rounded-bl-none shadow-slate-950/40'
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
                      <div className="p-8 text-center bg-slate-950 text-slate-500 font-mono text-xs flex flex-col items-center gap-2">
                        <Flame className="w-6 h-6 text-pink-500 animate-pulse" />
                        <span>IMAGE BURNED INTO ASHES</span>
                      </div>
                    ) : revealedImages[msg.id] > 0 ? (
                      <div className="relative">
                        <img src={msg.mediaUrl} alt="Ephemeral Attachment" className="w-full h-auto object-cover" />
                        <div className="absolute top-2 right-2 px-2.5 py-1 rounded-full bg-black/80 backdrop-blur-md text-pink-400 font-mono text-xs flex items-center gap-1.5 border border-pink-500/40">
                          <Flame className="w-3.5 h-3.5" />
                          <span>Burn in {revealedImages[msg.id]}s</span>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => toggleRevealImage(msg.id)}
                        className="w-full p-8 bg-slate-900/90 hover:bg-slate-800 transition-colors flex flex-col items-center justify-center gap-3 text-cyan-400 group/reveal"
                      >
                        <Eye className="w-8 h-8 group-hover/reveal:scale-110 transition-transform" />
                        <span className="font-mono text-xs font-bold text-slate-200">
                          TAP TO REVEAL (5s Self-Destruct)
                        </span>
                      </button>
                    )}
                  </div>
                )}

                {msg.voiceNote && (
                  <div className="flex items-center gap-3 mt-1 p-2 rounded-xl bg-black/30 border border-white/10">
                    <AudioPlayer src={msg.voiceNote} />
                    <span className="text-xs font-mono text-slate-300">Voice Note</span>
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

      {/* INPUT PANEL */}
      <footer className="relative rounded-2xl bg-slate-900/90 border border-slate-800 backdrop-blur-xl p-3 shadow-xl">
        {showEmojiPicker && (
          <div className="absolute bottom-full left-4 mb-3 p-3 rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl flex flex-wrap gap-2 max-w-xs z-50">
            {EMOJI_LIST.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => {
                  setInputText(prev => prev + emoji);
                  setShowEmojiPicker(false);
                }}
                className="text-2xl p-1.5 rounded-xl hover:bg-slate-800 transition-colors"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {isRecording && (
          <div className="flex items-center justify-between px-4 py-2 bg-red-500/20 border border-red-500/40 rounded-xl mb-2">
            <div className="flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-red-500 animate-ping" />
              <span className="font-mono text-sm text-red-300 font-bold">
                Recording Audio Note ({recordingTime}s)...
              </span>
            </div>
            <button
              onClick={stopRecording}
              className="px-4 py-1.5 rounded-lg bg-red-500 hover:bg-red-600 text-white font-mono text-xs font-bold transition-colors"
            >
              Send Voice Note
            </button>
          </div>
        )}

        <form onSubmit={handleSendText} className="flex items-center gap-2">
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
            className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-cyan-400 transition-colors"
            title="Attach Blur-to-Reveal Ephemeral Image"
          >
            <ImageIcon className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
            className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-yellow-400 transition-colors"
            title="Emoji drawer"
          >
            <Smile className="w-5 h-5" />
          </button>

          <input
            type="text"
            placeholder={partnerStatus !== 'active' ? 'Encounter ended...' : 'Type an anonymous message...'}
            disabled={partnerStatus !== 'active'}
            value={inputText}
            onChange={handleInputChange}
            className="flex-1 px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-sans placeholder:text-slate-600 focus:outline-none focus:border-purple-500 transition-colors disabled:opacity-50"
          />

          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            className={`p-3 rounded-xl transition-colors ${
              isRecording
                ? 'bg-red-500 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-pink-400'
            }`}
            title="Hold to Record Voice Note"
          >
            <Mic className="w-5 h-5" />
          </button>

          <button
            type="submit"
            disabled={!inputText.trim() || partnerStatus !== 'active'}
            className="p-3 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white transition-all shadow-lg shadow-purple-600/30 disabled:opacity-40 disabled:shadow-none"
          >
            <Send className="w-5 h-5" />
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
    <div className="flex items-center gap-1 text-[10px] font-mono text-pink-300 bg-pink-950/60 border border-pink-500/30 px-2 py-0.5 rounded-full mb-1.5 w-max">
      <Flame className="w-3 h-3 text-pink-400 animate-pulse" />
      <span>Self-destruct: {remaining}s</span>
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
      className="p-2 rounded-lg bg-purple-500/20 hover:bg-purple-500/40 text-purple-300 transition-colors"
    >
      {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
    </button>
  );
}
