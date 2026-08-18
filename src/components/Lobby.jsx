import React, { useState } from 'react';
import { Ghost, Users, Lock, Zap, ShieldAlert, Sparkles, RefreshCw, KeyRound, ArrowRight, Flame, Search, Edit3, Check } from 'lucide-react';
import { soundFx } from '../utils/soundEffects';

const AVATAR_OPTIONS = ['👻', '👾', '👽', '💀', '🕵️‍♂️', '🥷', '🎭', '🔮', '⚡', '🌙', '🌌', '🤖', '🦊', '🐲', '⚡'];

const ROOM_NOUNS = ['SANCTUARY', 'SPECTRE', 'WRAITH', 'CIPHER', 'HAVEN', 'CHAMBER', 'NEXUS', 'VOID', 'LANCE', 'ORBIT'];
const ROOM_ADJS = ['PHANTOM', 'CYBER', 'SHADOW', 'SPECTRAL', 'ECLIPSE', 'VAPOR', 'SILENT', 'OBSIDIAN', 'GHOST'];

function generateAutoRoomName() {
  const adj = ROOM_ADJS[Math.floor(Math.random() * ROOM_ADJS.length)];
  const noun = ROOM_NOUNS[Math.floor(Math.random() * ROOM_NOUNS.length)];
  const num = Math.floor(100 + Math.random() * 900);
  return `${adj}-${noun}-${num}`;
}

function generateAutoPasscode() {
  return Math.floor(1000 + Math.random() * 9000).toString();
}

export default function Lobby({
  profile,
  onUpdateProfile,
  onRegenerateProfile,
  onStartRandomMatch,
  onTargetMatchRequest,
  onStartSquadMatch,
  onCreateSecretRoom,
  onJoinSecretRoom,
  stats,
  queueState,
  onCancelQueue
}) {
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [customAlias, setCustomAlias] = useState(profile.alias);
  const [customAvatar, setCustomAvatar] = useState(profile.avatar);

  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const [targetHandle, setTargetHandle] = useState('');
  const [createRoomName, setCreateRoomName] = useState(generateAutoRoomName);
  const [createPasscode, setCreatePasscode] = useState(generateAutoPasscode);
  const [burnTimer, setBurnTimer] = useState(0);

  const [joinCode, setJoinCode] = useState('');
  const [joinPasscode, setJoinPasscode] = useState('');

  const rerollCredentials = () => {
    soundFx.playClick();
    setCreateRoomName(generateAutoRoomName());
    setCreatePasscode(generateAutoPasscode());
  };

  const handleSaveProfile = (e) => {
    e?.preventDefault();
    if (!customAlias.trim()) return;
    soundFx.playClick();
    onUpdateProfile({
      alias: customAlias.trim(),
      avatar: customAvatar
    });
    setIsEditingProfile(false);
  };

  const handleRandomClick = () => {
    soundFx.playClick();
    onStartRandomMatch();
  };

  const handleTargetSubmit = (e) => {
    e.preventDefault();
    if (!targetHandle.trim()) return;
    soundFx.playClick();
    onTargetMatchRequest(targetHandle.trim());
  };

  const handleSquadClick = () => {
    soundFx.playClick();
    onStartSquadMatch();
  };

  const handleCreateSubmit = (e) => {
    e.preventDefault();
    soundFx.playClick();
    onCreateSecretRoom({ roomName: createRoomName, passcode: createPasscode, burnTimer });
    setShowCreateModal(false);
  };

  const handleJoinSubmit = (e) => {
    e.preventDefault();
    soundFx.playClick();
    if (!joinCode) return;
    onJoinSecretRoom({ code: joinCode, passcode: joinPasscode });
    setShowJoinModal(false);
  };

  const isSearching = queueState?.status === 'waiting';

  return (
    <div className="relative z-10 min-h-screen flex flex-col items-center justify-center p-4 md:p-8 max-w-6xl mx-auto">

      {/* Top Stats Banner */}
      <div className="flex items-center gap-3 px-4 py-2 rounded-full bg-slate-900/80 border border-purple-500/30 backdrop-blur-md mb-6 shadow-lg shadow-purple-950/20">
        <span className="relative flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
        </span>
        <span className="text-xs font-mono text-cyan-300 uppercase tracking-widest font-bold">
          {stats.onlineGhosts || 1} Ghosts Active Online
        </span>
      </div>

      {/* Title */}
      <div className="text-center mb-8">
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight font-sans text-transparent bg-clip-text bg-gradient-to-r from-purple-400 via-cyan-400 to-pink-400 mb-3 flex items-center justify-center gap-3">
          <Ghost className="w-10 h-10 md:w-14 md:h-14 text-purple-400 animate-bounce" />
          GHOST CHAT
        </h1>
        <p className="text-slate-400 text-sm md:text-base max-w-xl mx-auto font-mono">
          Zero-trace anonymous real-time chatting platform. No log in. Zero persistence. Messages & rooms burn into thin air.
        </p>
      </div>

      {/* CUSTOMIZABLE ANONYMOUS IDENTITY CARD */}
      <div className="w-full max-w-lg mb-8 p-5 rounded-2xl bg-slate-900/80 border border-slate-800 backdrop-blur-xl shadow-2xl relative group">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1">
            <div className="relative group/avatar">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-purple-600 to-cyan-500 flex items-center justify-center text-3xl shadow-lg shadow-purple-500/20 ring-2 ring-purple-400/30">
                {isEditingProfile ? customAvatar : profile.avatar}
              </div>
            </div>

            {isEditingProfile ? (
              <form onSubmit={handleSaveProfile} className="flex-1 space-y-2">
                <input
                  type="text"
                  required
                  maxLength={25}
                  value={customAlias}
                  onChange={(e) => setCustomAlias(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-slate-950 border border-purple-500/50 text-white font-mono text-sm font-bold focus:outline-none focus:border-cyan-400"
                  placeholder="Enter custom handle"
                />

                {/* Avatar Picker Palette */}
                <div className="flex gap-1 overflow-x-auto max-w-xs custom-scrollbar py-1">
                  {AVATAR_OPTIONS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setCustomAvatar(emoji)}
                      className={`text-lg p-1 rounded-lg transition-transform hover:scale-125 ${customAvatar === emoji ? 'bg-purple-600/40 ring-1 ring-purple-400' : 'bg-slate-950'
                        }`}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              </form>
            ) : (
              <div>
                <div className="text-xs font-mono text-purple-400 font-semibold uppercase tracking-wider flex items-center gap-1.5">
                  <span>Anonymous Identity</span>
                  <button
                    onClick={() => {
                      setCustomAlias(profile.alias);
                      setCustomAvatar(profile.avatar);
                      setIsEditingProfile(true);
                    }}
                    className="text-slate-400 hover:text-cyan-300 transition-colors p-0.5"
                    title="Custom Edit Handle"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="text-xl font-bold font-mono text-white flex items-center gap-2">
                  {profile.alias}
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            {isEditingProfile ? (
              <button
                type="button"
                onClick={handleSaveProfile}
                className="p-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold transition-all flex items-center gap-1.5 text-xs font-mono shadow-lg shadow-cyan-500/30"
              >
                <Check className="w-4 h-4" />
                <span>Save</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setCustomAlias(profile.alias);
                    setCustomAvatar(profile.avatar);
                    setIsEditingProfile(true);
                  }}
                  className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700/50"
                  title="Edit Custom Handle"
                >
                  <Edit3 className="w-4 h-4 text-purple-400" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    soundFx.playClick();
                    onRegenerateProfile();
                  }}
                  className="p-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-all flex items-center gap-2 border border-slate-700/50 hover:border-purple-500/50 group/btn"
                  title="Randomize / Reroll Identity"
                >
                  <RefreshCw className="w-5 h-5 group-hover/btn:rotate-180 transition-transform duration-500 text-cyan-400" />
                  <span className="hidden sm:inline text-xs font-mono">Reroll</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Main Choice Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl mb-8">

        {/* Mode 1: 1-on-1 Speed Ghosting */}
        <div className="group relative rounded-3xl p-6 bg-gradient-to-b from-slate-900/90 to-slate-950/90 border border-purple-500/30 hover:border-purple-500/80 transition-all duration-300 shadow-xl hover:shadow-purple-500/20 flex flex-col justify-between overflow-hidden">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-500/40 flex items-center justify-center text-purple-400 mb-4 shadow-lg shadow-purple-500/10">
              <Zap className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-bold font-sans text-white mb-2 group-hover:text-purple-300 transition-colors">
              Speed Ghosting (1-on-1)
            </h2>
            <p className="text-slate-400 text-sm font-sans mb-4">
              Auto-find an online stranger OR send a direct request to a specific Ghost handle.
            </p>

            <form onSubmit={handleTargetSubmit} className="mb-4">
              <div className="relative">
                <input
                  type="text"
                  placeholder="Target Handle (e.g. Phantom-892)"
                  value={targetHandle}
                  onChange={(e) => setTargetHandle(e.target.value)}
                  className="w-full pl-9 pr-24 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono text-xs placeholder:text-slate-600 focus:outline-none focus:border-purple-500 transition-colors"
                />
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <button
                  type="submit"
                  disabled={!targetHandle.trim() || isSearching}
                  className="absolute right-1 top-1 bottom-1 px-3 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-mono text-xs font-bold transition-all disabled:opacity-40"
                >
                  Request
                </button>
              </div>
            </form>
          </div>

          <div>
            {isSearching && queueState.mode === 'pair' ? (
              <button
                onClick={onCancelQueue}
                className="w-full py-3.5 rounded-2xl bg-red-500/20 hover:bg-red-500/30 text-red-300 font-bold border border-red-500/40 transition-all flex items-center justify-center gap-2 animate-pulse text-sm"
              >
                <RefreshCw className="w-4 h-4 animate-spin" />
                Searching Stranger... (Cancel)
              </button>
            ) : (
              <button
                onClick={handleRandomClick}
                disabled={isSearching}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold font-sans shadow-lg shadow-purple-600/30 hover:shadow-purple-500/50 transition-all flex items-center justify-center gap-2 group/btn disabled:opacity-40 text-sm"
              >
                <span>Auto-Find Stranger</span>
                <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
              </button>
            )}
          </div>
        </div>

        {/* Mode 2: 4-Ghost Circle */}
        <div className="group relative rounded-3xl p-6 bg-gradient-to-b from-slate-900/90 to-slate-950/90 border border-pink-500/40 hover:border-pink-500/80 transition-all duration-300 shadow-xl hover:shadow-pink-500/20 flex flex-col justify-between overflow-hidden ring-1 ring-pink-500/20">
          <div className="absolute top-2 right-2 px-2.5 py-0.5 rounded-full bg-pink-950/80 border border-pink-500/40 text-[10px] font-mono text-pink-300 font-bold uppercase">
            4-Party Squad
          </div>

          <div>
            <div className="w-12 h-12 rounded-2xl bg-pink-500/20 border border-pink-500/40 flex items-center justify-center text-pink-400 mb-4 shadow-lg shadow-pink-500/10">
              <Users className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-bold font-sans text-white mb-2 group-hover:text-pink-300 transition-colors">
              4-Ghost Circle
            </h2>
            <p className="text-slate-400 text-sm font-sans mb-6">
              Match 4 strangers together. Chat in real-time, then auto-vanish after 3 minutes like you never existed.
            </p>
          </div>

          <div>
            {isSearching && queueState.mode === 'squad' ? (
              <button
                onClick={onCancelQueue}
                className="w-full py-3.5 rounded-2xl bg-red-500/20 hover:bg-red-500/30 text-red-300 font-bold border border-red-500/40 transition-all flex items-center justify-center gap-2 animate-pulse text-sm"
              >
                <RefreshCw className="w-4 h-4 animate-spin" />
                Squad Queue ({queueState.count}/4)... (Cancel)
              </button>
            ) : (
              <button
                onClick={handleSquadClick}
                disabled={isSearching}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-pink-600 to-rose-600 hover:from-pink-500 hover:to-rose-500 text-white font-bold font-sans shadow-lg shadow-pink-600/30 hover:shadow-pink-500/50 transition-all flex items-center justify-center gap-2 group/btn disabled:opacity-40 text-sm"
              >
                <span>Join 4-Ghost Circle</span>
                <Users className="w-4 h-4 group-hover/btn:scale-110 transition-transform" />
              </button>
            )}
          </div>
        </div>

        {/* Mode 3: Secret Passcode Room */}
        <div className="group relative rounded-3xl p-6 bg-gradient-to-b from-slate-900/90 to-slate-950/90 border border-cyan-500/30 hover:border-cyan-500/80 transition-all duration-300 shadow-xl hover:shadow-cyan-500/20 flex flex-col justify-between overflow-hidden">
          <div>
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-500/40 flex items-center justify-center text-cyan-400 mb-4 shadow-lg shadow-cyan-500/10">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-bold font-sans text-white mb-2 group-hover:text-cyan-300 transition-colors">
              Secret Passcode Room
            </h2>
            <p className="text-slate-400 text-sm font-sans mb-6">
              Create a room with auto-generated room name, passcode PIN, and self-destruct timers.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => {
                soundFx.playClick();
                setCreateRoomName(generateAutoRoomName());
                setCreatePasscode(generateAutoPasscode());
                setShowCreateModal(true);
              }}
              className="py-3.5 px-4 rounded-2xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 font-bold border border-cyan-500/40 transition-all flex items-center justify-center gap-2 text-sm"
            >
              <Sparkles className="w-4 h-4" />
              Create
            </button>
            <button
              onClick={() => {
                soundFx.playClick();
                setShowJoinModal(true);
              }}
              className="py-3.5 px-4 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold border border-slate-700 transition-all flex items-center justify-center gap-2 text-sm"
            >
              <KeyRound className="w-4 h-4 text-cyan-400" />
              Join Code
            </button>
          </div>
        </div>

      </div>

      {/* Security Disclaimer Strip */}
      <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-mono text-slate-500">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-purple-400" />
          <span>RAM Zero-Persistence</span>
        </div>
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-cyan-400" />
          <span>Accept / Reject Handshake</span>
        </div>
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 text-pink-400" />
          <span>AES-256 E2EE Encrypted</span>
        </div>
      </div>

      {/* DEDICATED BOTTOM FOOTER (Further down the page) */}
      <footer className="mt-12 pb-4 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-purple-950/80 border border-purple-500/50 text-purple-200 font-bold font-mono text-xs shadow-xl shadow-purple-950/60 hover:scale-105 transition-transform ring-1 ring-purple-400/20">
          <span>✨ Made By 👻 Abhi</span>
        </div>
      </footer>



      {/* CREATE ROOM MODAL */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-slate-900 border border-cyan-500/40 rounded-3xl p-6 shadow-2xl relative">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold font-sans text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-cyan-400" /> Create Secret Ghost Room
              </h3>
              <button
                type="button"
                onClick={rerollCredentials}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 text-xs font-mono flex items-center gap-1 border border-cyan-500/30 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Reroll
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-cyan-400 uppercase font-bold mb-1.5">
                  Auto-Generated Room Name
                </label>
                <input
                  type="text"
                  required
                  value={createRoomName}
                  onChange={(e) => setCreateRoomName(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-cyan-500/40 text-cyan-200 font-mono font-bold uppercase tracking-wider focus:outline-none focus:border-cyan-400 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-purple-400 uppercase font-bold mb-1.5">
                  Auto-Generated Passcode PIN
                </label>
                <input
                  type="text"
                  required
                  value={createPasscode}
                  onChange={(e) => setCreatePasscode(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-purple-500/40 text-purple-200 font-mono font-bold tracking-widest focus:outline-none focus:border-purple-400 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-300 uppercase mb-1.5">
                  Default Message Burn Timer
                </label>
                <select
                  value={burnTimer}
                  onChange={(e) => setBurnTimer(Number(e.target.value))}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none focus:border-cyan-500 transition-colors"
                >
                  <option value={0}>Off (Manual Delete)</option>
                  <option value={10}>10 Seconds Burn</option>
                  <option value={30}>30 Seconds Burn</option>
                  <option value={60}>1 Minute Burn</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-300 font-mono text-sm hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold font-sans text-sm transition-colors shadow-lg shadow-cyan-500/30"
                >
                  Launch Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* JOIN ROOM MODAL */}
      {showJoinModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-slate-900 border border-purple-500/40 rounded-3xl p-6 shadow-2xl relative">
            <h3 className="text-2xl font-bold font-sans text-white mb-1 flex items-center gap-2">
              <KeyRound className="w-6 h-6 text-purple-400" /> Enter Secret Room Code
            </h3>
            <p className="text-slate-400 text-xs font-mono mb-6">
              Enter the code provided by your host (e.g. GHOST-AB12).
            </p>

            <form onSubmit={handleJoinSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-mono text-slate-300 uppercase mb-2">
                  Room Code *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. GHOST-AB12"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono uppercase tracking-widest placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-600 focus:outline-none focus:border-purple-500 transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-mono text-slate-300 uppercase mb-2">
                  Passcode PIN *
                </label>
                <input
                  type="password"
                  placeholder="Enter passcode PIN"
                  value={joinPasscode}
                  onChange={(e) => setJoinPasscode(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono placeholder:text-slate-600 focus:outline-none focus:border-purple-500 transition-colors"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowJoinModal(false)}
                  className="flex-1 py-3 rounded-xl bg-slate-800 text-slate-300 font-mono text-sm hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold font-sans text-sm transition-colors shadow-lg shadow-purple-600/30"
                >
                  Join Room
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
