import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';
import GhostCanvas from './components/GhostCanvas';
import Lobby from './components/Lobby';
import ChatRoom from './components/ChatRoom';
import EncounterRequestModal from './components/EncounterRequestModal';
import { soundFx } from './utils/soundEffects';
import { deriveRoomKey, encryptPayload, decryptPayload } from './utils/cryptoEngine';

const ADJECTIVES = ['Phantom', 'Spectre', 'Shadow', 'Vapor', 'Eclipse', 'Mirage', 'Wraith', 'Cipher', 'Void', 'Spectral'];
const EMOJIS = ['👻', '👾', '👽', '💀', '🕵️‍♂️', '🥷', '🎭', '🔮', '⚡', '🌙', '🌌'];

function generateRandomProfile() {
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const num = Math.floor(100 + Math.random() * 900);
  const avatar = EMOJIS[Math.floor(Math.random() * EMOJIS.length)];
  return {
    alias: `${adj}-${num}`,
    avatar
  };
}

export default function App() {
  const [socket, setSocket] = useState(null);
  const [profile, setProfile] = useState(generateRandomProfile);
  const [view, setView] = useState('lobby');
  const [chatMode, setChatMode] = useState('random');
  
  const [roomId, setRoomId] = useState('');
  const [roomName, setRoomName] = useState('');
  const [passcode, setPasscode] = useState('');
  const [partner, setPartner] = useState(null);
  const [squadMembers, setSquadMembers] = useState([]);
  const [squadDurationSec, setSquadDurationSec] = useState(180);

  const [memberCount, setMemberCount] = useState(1);
  const [partnerStatus, setPartnerStatus] = useState('active');
  const [partnerTyping, setPartnerTyping] = useState(false);

  const [messages, setMessages] = useState([]);
  const [stats, setStats] = useState({ onlineGhosts: 1, inQueue: 0, activeRooms: 0 });
  const [queueState, setQueueState] = useState({ status: 'idle', mode: 'pair', count: 0, needed: 2 });

  // Incoming Connection Handshake Request Modal State
  const [incomingRequest, setIncomingRequest] = useState(null); // { senderSocketId, senderProfile }

  const roomCryptoKeyRef = useRef(null);

  useEffect(() => {
    const handleUnload = () => {
      if (socket) {
        socket.emit('vaporize-panic');
      }
      setMessages([]);
      roomCryptoKeyRef.current = null;
    };

    window.addEventListener('beforeunload', handleUnload);
    window.addEventListener('pagehide', handleUnload);

    return () => {
      window.removeEventListener('beforeunload', handleUnload);
      window.removeEventListener('pagehide', handleUnload);
    };
  }, [socket]);

  useEffect(() => {
    const socketUrl = window.location.port === '5173' ? 'http://localhost:3002' : undefined;
    const newSocket = io(socketUrl, {
      transports: ['websocket', 'polling']
    });

    setSocket(newSocket);

    newSocket.on('connect', () => {
      console.log('Connected to Ghost Secure Node:', newSocket.id);
      newSocket.emit('set-profile', profile);
    });

    newSocket.on('stats-update', (newStats) => {
      setStats(newStats);
    });

    newSocket.on('queue-status', (qState) => {
      setQueueState(qState);
    });

    // Handle Direct Targeted Search Errors & Confirmations
    newSocket.on('direct-match-error', (errMsg) => {
      alert(`Search Alert: ${errMsg}`);
    });

    newSocket.on('direct-request-sent', ({ targetAlias }) => {
      alert(`👻 Encounter invitation sent to "${targetAlias}". Awaiting response...`);
    });

    newSocket.on('encounter-request-rejected', ({ declinedByAlias }) => {
      alert(`🚫 Ghost "${declinedByAlias}" declined the encounter invitation.`);
    });

    // Real-Time Incoming Encounter Request Modal Trigger
    newSocket.on('incoming-encounter-request', (reqData) => {
      soundFx.playMatched();
      setIncomingRequest(reqData);
    });

    // 2-Player Stranger / Direct Matched
    newSocket.on('stranger-matched', async ({ roomId, partner }) => {
      soundFx.playMatched();
      setQueueState({ status: 'idle', mode: 'pair', count: 0 });
      setIncomingRequest(null);
      
      roomCryptoKeyRef.current = await deriveRoomKey(roomId);

      setRoomId(roomId);
      setPartner(partner);
      setChatMode('random');
      setPartnerStatus('active');
      setMessages([]);
      setView('chat');
    });

    // 4-Ghost Phantom Circle Match
    newSocket.on('squad-matched', async ({ roomId, squadMembers, durationSec }) => {
      soundFx.playMatched();
      setQueueState({ status: 'idle', mode: 'squad', count: 0 });
      setIncomingRequest(null);

      roomCryptoKeyRef.current = await deriveRoomKey(roomId);

      setRoomId(roomId);
      setSquadMembers(squadMembers.map(m => ({ ...m, status: 'active' })));
      setSquadDurationSec(durationSec || 180);
      setChatMode('squad');
      setMemberCount(squadMembers.length);
      setPartnerStatus('active');
      setMessages([]);
      setView('chat');
    });

    newSocket.on('squad-session-expired', () => {
      soundFx.playVaporize();
      alert('💥 4-Ghost Circle Session Expired! Room auto-vanished like it never existed.');
      handleReturnToLobby();
    });

    newSocket.on('skipped-success', () => {
      setMessages([]);
      setPartnerStatus('active');
    });

    newSocket.on('secret-room-created', async ({ code, roomName, passcode }) => {
      soundFx.playMatched();

      roomCryptoKeyRef.current = await deriveRoomKey(code);

      setRoomId(code);
      setRoomName(roomName || code);
      setPasscode(passcode || '');
      setPartner(null);
      setChatMode('secret');
      setMemberCount(1);
      setPartnerStatus('active');
      setMessages([]);
      setView('chat');
    });

    newSocket.on('secret-room-joined', async ({ code, roomName, passcode, memberCount }) => {
      soundFx.playMatched();

      roomCryptoKeyRef.current = await deriveRoomKey(code);

      setRoomId(code);
      setRoomName(roomName || code);
      setPasscode(passcode || '');
      setChatMode('secret');
      setMemberCount(memberCount);
      setPartnerStatus('active');
      setMessages([]);
      setView('chat');
    });

    newSocket.on('secret-room-error', (errMsg) => {
      alert(`Secret Room Security Alert: ${errMsg}`);
    });

    newSocket.on('room-user-joined', ({ profile, memberCount }) => {
      soundFx.playReceive();
      setMemberCount(memberCount);
      setPartner(profile);
      setPartnerStatus('active');

      setMessages((prev) => [
        ...prev,
        {
          id: `sys_${Date.now()}`,
          isSystem: true,
          text: `✨ ${profile?.alias || 'A Ghost'} entered the room`
        }
      ]);
    });

    newSocket.on('room-user-left', ({ socketId, leftAlias, leftAvatar, memberCount, reason }) => {
      setMemberCount(memberCount);
      if (memberCount <= 1) {
        setPartnerStatus(reason === 'vaporized' ? 'vaporized' : 'left');
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `sys_${Date.now()}`,
          isSystem: true,
          text: `🔥 ${leftAvatar || '👻'} ${leftAlias || 'Ghost'} has vanished from the encounter`
        }
      ]);
    });

    newSocket.on('squad-member-left', ({ leftSocketId, leftAlias, leftAvatar, memberCount }) => {
      setMemberCount(memberCount);

      setSquadMembers((prev) =>
        prev.map((m) =>
          m.socketId === leftSocketId ? { ...m, status: 'left' } : m
        )
      );

      setMessages((prev) => [
        ...prev,
        {
          id: `sys_${Date.now()}`,
          isSystem: true,
          text: `🔥 ${leftAvatar || '👻'} ${leftAlias || 'Ghost'} has vanished from the circle`
        }
      ]);
    });

    newSocket.on('new-message', async (incomingData) => {
      let finalMsg = incomingData;

      if (incomingData.encryptedPayload && roomCryptoKeyRef.current) {
        const decryptedBody = await decryptPayload(incomingData.encryptedPayload, roomCryptoKeyRef.current);
        finalMsg = {
          ...incomingData,
          ...decryptedBody
        };
      }

      if (finalMsg.senderId !== newSocket.id) {
        soundFx.playReceive();
      }
      
      setMessages((prev) => [...prev, finalMsg]);

      if (finalMsg.burnTimer > 0) {
        setTimeout(() => {
          setMessages((prev) => prev.filter((m) => m.id !== finalMsg.id));
        }, finalMsg.burnTimer * 1000);
      }
    });

    newSocket.on('user-typing', ({ isTyping }) => {
      setPartnerTyping(isTyping);
    });

    newSocket.on('partner-left', ({ reason }) => {
      setPartnerStatus(reason === 'vaporized' ? 'vaporized' : 'left');
      setPartnerTyping(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `sys_${Date.now()}`,
          isSystem: true,
          text: `🔥 Stranger has left the encounter`
        }
      ]);
    });

    newSocket.on('vaporized-confirm', () => {
      soundFx.playVaporize();
      handleReturnToLobby();
    });

    return () => {
      newSocket.close();
    };
  }, []);

  const handleUpdateProfile = (newProfile) => {
    setProfile(newProfile);
    if (socket) {
      socket.emit('set-profile', newProfile);
    }
  };

  const handleRegenerateProfile = () => {
    const newProf = generateRandomProfile();
    setProfile(newProf);
    if (socket) {
      socket.emit('set-profile', newProf);
    }
  };


  const handleStartRandomMatch = () => {
    if (!socket) return;
    socket.emit('find-stranger', profile);
  };

  const handleTargetMatchRequest = (targetAlias) => {
    if (!socket) return;
    socket.emit('request-direct-match', { targetAlias });
  };

  const handleAcceptEncounter = () => {
    if (!socket || !incomingRequest) return;
    socket.emit('respond-encounter-request', {
      senderSocketId: incomingRequest.senderSocketId,
      accepted: true
    });
    setIncomingRequest(null);
  };

  const handleDeclineEncounter = () => {
    if (!socket || !incomingRequest) return;
    socket.emit('respond-encounter-request', {
      senderSocketId: incomingRequest.senderSocketId,
      accepted: false
    });
    setIncomingRequest(null);
  };

  const handleStartSquadMatch = () => {
    if (!socket) return;
    socket.emit('find-squad', profile);
  };

  const handleCancelQueue = () => {
    if (!socket) return;
    if (queueState.mode === 'squad') {
      socket.emit('leave-squad-queue');
    } else {
      socket.emit('leave-queue');
    }
    setQueueState({ status: 'idle', mode: 'pair', count: 0 });
  };

  const handleCreateSecretRoom = ({ roomName, passcode, burnTimer }) => {
    if (!socket) return;
    socket.emit('create-secret-room', { roomName, passcode, burnTimer });
  };

  const handleJoinSecretRoom = ({ code, passcode }) => {
    if (!socket) return;
    socket.emit('join-secret-room', { code, passcode });
  };

  const handleSendMessage = async (msgData) => {
    if (!socket || !roomId) return;
    const msgId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    let encryptedPayload = null;
    if (roomCryptoKeyRef.current) {
      encryptedPayload = await encryptPayload(msgData, roomCryptoKeyRef.current);
    }

    const msgPayload = {
      id: msgId,
      roomId,
      burnTimer: msgData.burnTimer || 0,
      encryptedPayload,
      ...msgData
    };

    socket.emit('send-message', msgPayload);
  };

  const handleSendTyping = (isTyping) => {
    if (!socket || !roomId) return;
    socket.emit('typing', { roomId, isTyping });
  };

  const handleSkipPartner = () => {
    if (!socket) return;
    socket.emit('skip-stranger');
  };

  const handleLeaveRoom = () => {
    if (!socket) return;
    socket.emit('leave-current-room', { roomId });
    handleReturnToLobby();
  };

  const handleVaporizePanic = () => {
    if (!socket) return;
    socket.emit('vaporize-panic');
    handleReturnToLobby();
  };

  const handleReturnToLobby = () => {
    setView('lobby');
    setRoomId('');
    setRoomName('');
    setPasscode('');
    setPartner(null);
    setSquadMembers([]);
    setMessages([]);
    setPartnerStatus('active');
    setPartnerTyping(false);
    setIncomingRequest(null);
    setQueueState({ status: 'idle', mode: 'pair', count: 0 });
    roomCryptoKeyRef.current = null;
  };

  return (
    <div className="relative min-h-screen bg-[#07080c] text-slate-100 font-sans selection:bg-purple-500 selection:text-white">
      <GhostCanvas />

      {/* Real-time Incoming Encounter Request Handshake Modal */}
      {incomingRequest && (
        <EncounterRequestModal
          request={incomingRequest}
          onAccept={handleAcceptEncounter}
          onDecline={handleDeclineEncounter}
        />
      )}

      {view === 'lobby' ? (
        <Lobby
          profile={profile}
          onUpdateProfile={handleUpdateProfile}
          onRegenerateProfile={handleRegenerateProfile}
          onStartRandomMatch={handleStartRandomMatch}
          onTargetMatchRequest={handleTargetMatchRequest}
          onStartSquadMatch={handleStartSquadMatch}
          onCreateSecretRoom={handleCreateSecretRoom}
          onJoinSecretRoom={handleJoinSecretRoom}
          stats={stats}
          queueState={queueState}
          onCancelQueue={handleCancelQueue}
        />
      ) : (

        <ChatRoom
          mode={chatMode}
          roomId={roomId}
          roomName={roomName}
          passcode={passcode}
          partner={partner}
          squadMembers={squadMembers}
          squadDurationSec={squadDurationSec}
          myProfile={{ ...profile, socketId: socket?.id }}
          memberCount={memberCount}
          onSendMessage={handleSendMessage}
          onSendTyping={handleSendTyping}
          onSkipPartner={handleSkipPartner}
          onLeaveRoom={handleLeaveRoom}
          onVaporizePanic={handleVaporizePanic}
          messages={messages}
          partnerTyping={partnerTyping}
          partnerStatus={partnerStatus}
        />
      )}
    </div>
  );
}
