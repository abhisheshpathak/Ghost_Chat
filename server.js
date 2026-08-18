import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);

// HTTP Security Headers
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' ws: wss: http: https:; media-src 'self' data: blob:; frame-ancestors 'none'; object-src 'none';"
  );
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), payment=(), microphone=(self)');
  next();
});

const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  },
  maxHttpBufferSize: 5e6 // 5MB limit
});

let PORT = process.env.PORT || 3001;

function startServer(portToTry) {
  httpServer.listen(portToTry, () => {
    PORT = portToTry;
    console.log(`👻 Ghost Chat Realtime Engine listening on http://localhost:${PORT}`);
  }).on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.log(`Port ${portToTry} in use, trying port ${portToTry + 1}...`);
      startServer(portToTry + 1);
    } else {
      console.error(err);
    }
  });
}

// In-Memory Data Structures (Zero Persistence)
const waitingQueue = [];
const squadQueue = [];
const activePairs = new Map();
const squadRooms = new Map();
const secretRooms = new Map();
const userProfiles = new Map();
const socketRateLimits = new Map();

const ROOM_NOUNS = ['SANCTUARY', 'SPECTRE', 'WRAITH', 'CIPHER', 'HAVEN', 'CHAMBER', 'NEXUS', 'VOID', 'LANCE', 'ORBIT'];
const ROOM_ADJS = ['PHANTOM', 'CYBER', 'SHADOW', 'SPECTRAL', 'ECLIPSE', 'VAPOR', 'SILENT', 'OBSIDIAN', 'GHOST'];

const SQUAD_NAMES = [
  { alias: 'Phantom Alpha', avatar: '👻', color: 'purple' },
  { alias: 'Spectre Beta', avatar: '👾', color: 'cyan' },
  { alias: 'Mirage Gamma', avatar: '👽', color: 'emerald' },
  { alias: 'Cipher Delta', avatar: '💀', color: 'pink' }
];

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `GHOST-${code}`;
}

function generateAutoRoomName() {
  const adj = ROOM_ADJS[Math.floor(Math.random() * ROOM_ADJS.length)];
  const noun = ROOM_NOUNS[Math.floor(Math.random() * ROOM_NOUNS.length)];
  const num = Math.floor(100 + Math.random() * 900);
  return `${adj}-${noun}-${num}`;
}

function getOnlineStats() {
  return {
    onlineGhosts: io.sockets.sockets.size,
    inQueue: waitingQueue.length + squadQueue.length,
    activeRooms: secretRooms.size + Math.floor(activePairs.size / 2) + squadRooms.size
  };
}

function checkRateLimit(socketId) {
  const now = Date.now();
  const limit = socketRateLimits.get(socketId) || { count: 0, lastReset: now };

  if (now - limit.lastReset > 1000) {
    limit.count = 1;
    limit.lastReset = now;
  } else {
    limit.count += 1;
  }

  socketRateLimits.set(socketId, limit);
  return limit.count <= 10;
}

io.on('connection', (socket) => {
  delete socket.handshake.headers['x-forwarded-for'];
  delete socket.handshake.headers['user-agent'];

  socket.on('set-profile', (profile) => {
    const cleanAlias = (profile?.alias || 'Ghost').trim().substring(0, 25).replace(/[<>]/g, '');
    const cleanAvatar = (profile?.avatar || '👻').substring(0, 5);
    userProfiles.set(socket.id, { alias: cleanAlias, avatar: cleanAvatar });
    io.emit('stats-update', getOnlineStats());
  });

  socket.emit('stats-update', getOnlineStats());

  // -------------------------------------------------------------
  // 2-PLAYER STRANGER MATCHMAKING
  // -------------------------------------------------------------
  socket.on('find-stranger', (profile) => {
    if (!checkRateLimit(socket.id)) return;

    // Clean duplicate queue entries
    const existingIndex = waitingQueue.findIndex(item => item.id === socket.id);
    if (existingIndex !== -1) waitingQueue.splice(existingIndex, 1);

    const cleanAlias = (profile?.alias || 'Ghost').trim().substring(0, 25).replace(/[<>]/g, '');
    const cleanProfile = { alias: cleanAlias, avatar: profile?.avatar || '👻' };
    userProfiles.set(socket.id, cleanProfile);

    while (waitingQueue.length > 0) {
      const partner = waitingQueue.shift();

      if (partner && partner.id !== socket.id && io.sockets.sockets.has(partner.id)) {
        const roomId = `stranger_${socket.id}_${partner.id}`;
        
        socket.join(roomId);
        partner.socket.join(roomId);

        activePairs.set(socket.id, { partnerId: partner.id, roomId, isSquad: false });
        activePairs.set(partner.id, { partnerId: socket.id, roomId, isSquad: false });

        const partnerProfile = userProfiles.get(partner.id);

        socket.emit('stranger-matched', {
          roomId,
          partner: partnerProfile
        });
        partner.socket.emit('stranger-matched', {
          roomId,
          partner: cleanProfile
        });

        io.emit('stats-update', getOnlineStats());
        return;
      }
    }

    waitingQueue.push({ id: socket.id, socket, profile: cleanProfile });
    socket.emit('queue-status', { status: 'waiting', mode: 'pair', count: 1 });
    io.emit('stats-update', getOnlineStats());
  });

  // TARGETED GHOST HANDLE SEARCH & REQUEST
  socket.on('request-direct-match', ({ targetAlias }) => {
    if (!checkRateLimit(socket.id)) return;

    const cleanTarget = (targetAlias || '').trim().toLowerCase();
    let targetSocketId = null;

    userProfiles.forEach((prof, sId) => {
      if (sId !== socket.id && prof?.alias?.toLowerCase() === cleanTarget) {
        targetSocketId = sId;
      }
    });

    if (!targetSocketId || !io.sockets.sockets.has(targetSocketId)) {
      return socket.emit('direct-match-error', `Ghost "${targetAlias}" is currently offline or unfindable.`);
    }

    const myProfile = userProfiles.get(socket.id);
    const targetSocket = io.sockets.sockets.get(targetSocketId);

    targetSocket.emit('incoming-encounter-request', {
      senderSocketId: socket.id,
      senderProfile: myProfile
    });

    socket.emit('direct-request-sent', { targetAlias });
  });

  // RESPOND TO ENCOUNTER REQUEST (ACCEPT / DECLINE)
  socket.on('respond-encounter-request', ({ senderSocketId, accepted }) => {
    if (!checkRateLimit(socket.id)) return;

    const senderSocket = io.sockets.sockets.get(senderSocketId);

    if (!senderSocket) {
      return socket.emit('direct-match-error', 'The requesting Ghost has already disconnected.');
    }

    if (!accepted) {
      senderSocket.emit('encounter-request-rejected', {
        declinedByAlias: userProfiles.get(socket.id)?.alias || 'Ghost'
      });
      return;
    }

    const roomId = `stranger_${socket.id}_${senderSocketId}`;
    socket.join(roomId);
    senderSocket.join(roomId);

    activePairs.set(socket.id, { partnerId: senderSocketId, roomId, isSquad: false });
    activePairs.set(senderSocketId, { partnerId: socket.id, roomId, isSquad: false });

    const myProfile = userProfiles.get(socket.id);
    const senderProfile = userProfiles.get(senderSocketId);

    socket.emit('stranger-matched', {
      roomId,
      partner: senderProfile
    });
    senderSocket.emit('stranger-matched', {
      roomId,
      partner: myProfile
    });

    io.emit('stats-update', getOnlineStats());
  });

  // -------------------------------------------------------------
  // 4-GHOST PHANTOM CIRCLE MATCHMAKING
  // -------------------------------------------------------------
  socket.on('find-squad', (profile) => {
    if (!checkRateLimit(socket.id)) return;

    const existingIndex = squadQueue.findIndex(item => item.id === socket.id);
    if (existingIndex !== -1) squadQueue.splice(existingIndex, 1);

    const cleanAlias = (profile?.alias || 'Ghost').trim().substring(0, 25).replace(/[<>]/g, '');
    const cleanProfile = { alias: cleanAlias, avatar: profile?.avatar || '👻' };
    userProfiles.set(socket.id, cleanProfile);

    squadQueue.push({ id: socket.id, socket, profile: cleanProfile });

    squadQueue.forEach((member) => {
      member.socket.emit('queue-status', {
        status: 'waiting',
        mode: 'squad',
        count: squadQueue.length,
        needed: 4
      });
    });

    if (squadQueue.length >= 4) {
      const squadMembers = squadQueue.splice(0, 4);
      const roomId = `squad_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
      const memberProfiles = [];
      const memberSockets = new Set();

      squadMembers.forEach((m, idx) => {
        const squadProfile = {
          ...SQUAD_NAMES[idx],
          socketId: m.id,
          status: 'active'
        };
        userProfiles.set(m.id, squadProfile);
        memberProfiles.push(squadProfile);
        memberSockets.add(m.id);

        m.socket.join(roomId);
        activePairs.set(m.id, { roomId, isSquad: true });
      });

      const SQUAD_DURATION_SEC = 180;
      const timer = setTimeout(() => {
        io.to(roomId).emit('squad-session-expired');
        
        memberSockets.forEach(sId => {
          const s = io.sockets.sockets.get(sId);
          if (s) s.leave(roomId);
          activePairs.delete(sId);
        });

        squadRooms.delete(roomId);
        io.emit('stats-update', getOnlineStats());
      }, SQUAD_DURATION_SEC * 1000);

      squadRooms.set(roomId, {
        members: memberSockets,
        profiles: memberProfiles,
        timer,
        createdAt: Date.now(),
        durationSec: SQUAD_DURATION_SEC
      });

      squadMembers.forEach((m, idx) => {
        m.socket.emit('squad-matched', {
          roomId,
          mySquadProfile: SQUAD_NAMES[idx],
          squadMembers: memberProfiles,
          durationSec: SQUAD_DURATION_SEC
        });
      });

      io.emit('stats-update', getOnlineStats());
    }
  });

  socket.on('leave-squad-queue', () => {
    const idx = squadQueue.findIndex(item => item.id === socket.id);
    if (idx !== -1) {
      squadQueue.splice(idx, 1);
      socket.emit('queue-status', { status: 'idle' });

      squadQueue.forEach((member) => {
        member.socket.emit('queue-status', {
          status: 'waiting',
          mode: 'squad',
          count: squadQueue.length,
          needed: 4
        });
      });

      io.emit('stats-update', getOnlineStats());
    }
  });

  socket.on('leave-queue', () => {
    const idx = waitingQueue.findIndex(item => item.id === socket.id);
    if (idx !== -1) {
      waitingQueue.splice(idx, 1);
      socket.emit('queue-status', { status: 'idle' });
      io.emit('stats-update', getOnlineStats());
    }
  });

  socket.on('skip-stranger', () => {
    if (!checkRateLimit(socket.id)) return;
    cleanupStrangerPair(socket.id, true);
    const profile = userProfiles.get(socket.id) || { alias: 'Anonymous Ghost' };
    socket.emit('skipped-success');
    socket.emit('find-stranger', profile);
  });

  // -------------------------------------------------------------
  // SECRET PASSCODE ROOMS
  // -------------------------------------------------------------
  socket.on('create-secret-room', ({ roomName, passcode, burnTimer }) => {
    if (!checkRateLimit(socket.id)) return;

    let roomCode = generateRoomCode();
    while (secretRooms.has(roomCode)) {
      roomCode = generateRoomCode();
    }

    const finalRoomName = (roomName || generateAutoRoomName()).trim().substring(0, 40).toUpperCase();
    const finalPasscode = (passcode || Math.floor(1000 + Math.random() * 9000).toString()).trim().substring(0, 30);

    const roomData = {
      code: roomCode,
      roomName: finalRoomName,
      passcode: finalPasscode,
      burnTimer: burnTimer || 0,
      createdBy: socket.id,
      createdAt: Date.now(),
      users: new Set([socket.id])
    };

    secretRooms.set(roomCode, roomData);
    socket.join(roomCode);

    socket.emit('secret-room-created', {
      code: roomCode,
      roomName: roomData.roomName,
      passcode: roomData.passcode,
      burnTimer: roomData.burnTimer
    });

    io.emit('stats-update', getOnlineStats());
  });

  socket.on('join-secret-room', ({ code, passcode }) => {
    if (!checkRateLimit(socket.id)) return;

    const cleanCode = (code || '').trim().toUpperCase();
    const cleanPass = (passcode || '').trim();
    const room = secretRooms.get(cleanCode);

    if (!room) {
      return socket.emit('secret-room-error', 'Room code not found or has vanished.');
    }

    if (room.users.size >= 4) {
      return socket.emit('secret-room-error', 'Room is full (Maximum 4 Ghosts capacity).');
    }

    if (room.passcode && room.passcode !== cleanPass) {
      return socket.emit('secret-room-error', 'Incorrect passcode PIN.');
    }

    room.users.add(socket.id);
    socket.join(cleanCode);

    const profile = userProfiles.get(socket.id) || { alias: 'Phantom Guest' };

    socket.emit('secret-room-joined', {
      code: cleanCode,
      roomName: room.roomName,
      passcode: room.passcode,
      burnTimer: room.burnTimer,
      memberCount: room.users.size
    });

    socket.to(cleanCode).emit('room-user-joined', {
      profile,
      memberCount: room.users.size
    });

    io.emit('stats-update', getOnlineStats());
  });

  // -------------------------------------------------------------
  // REAL-TIME MESSAGING
  // -------------------------------------------------------------
  socket.on('send-message', (msgData) => {
    if (!checkRateLimit(socket.id)) return;

    const profile = userProfiles.get(socket.id);
    const enrichedMsg = {
      ...msgData,
      senderId: socket.id,
      senderProfile: profile,
      timestamp: Date.now()
    };

    if (msgData.roomId) {
      io.to(msgData.roomId).emit('new-message', enrichedMsg);
    }
  });

  socket.on('typing', ({ roomId, isTyping }) => {
    if (!checkRateLimit(socket.id)) return;
    const profile = userProfiles.get(socket.id);
    socket.to(roomId).emit('user-typing', {
      senderId: socket.id,
      alias: profile?.alias || 'Ghost',
      isTyping
    });
  });

  // PANIC & VAPORIZE ACTION
  socket.on('vaporize-panic', () => {
    cleanupStrangerPair(socket.id, false, 'vaporized');
    cleanupSecretRooms(socket.id, 'vaporized');
    socket.emit('vaporized-confirm');
  });

  // DISCONNECT & CLEANUP
  socket.on('leave-current-room', ({ roomId }) => {
    if (!roomId) return;
    socket.leave(roomId);
    cleanupStrangerPair(socket.id, false, 'left');
    cleanupSecretRooms(socket.id, 'left');
  });

  socket.on('disconnect', () => {
    const idx2 = waitingQueue.findIndex(item => item.id === socket.id);
    if (idx2 !== -1) waitingQueue.splice(idx2, 1);

    const idx4 = squadQueue.findIndex(item => item.id === socket.id);
    if (idx4 !== -1) squadQueue.splice(idx4, 1);

    cleanupStrangerPair(socket.id, false, 'disconnected');
    cleanupSecretRooms(socket.id, 'disconnected');
    userProfiles.delete(socket.id);
    socketRateLimits.delete(socket.id);

    io.emit('stats-update', getOnlineStats());
  });

  function cleanupStrangerPair(socketId, isSkip = false, reason = 'left') {
    const pair = activePairs.get(socketId);
    if (pair) {
      if (pair.isSquad) {
        const squad = squadRooms.get(pair.roomId);
        if (squad) {
          squad.members.delete(socketId);
          const leftProfile = userProfiles.get(socketId);
          
          io.to(pair.roomId).emit('squad-member-left', {
            leftSocketId: socketId,
            leftAlias: leftProfile?.alias || 'Ghost',
            leftAvatar: leftProfile?.avatar || '👻',
            memberCount: squad.members.size,
            activeMemberIds: Array.from(squad.members),
            reason
          });

          if (squad.members.size <= 1) {
            clearTimeout(squad.timer);
            io.to(pair.roomId).emit('squad-session-expired');
            squadRooms.delete(pair.roomId);
          }
        }
      } else {
        const partnerSocket = io.sockets.sockets.get(pair.partnerId);
        if (partnerSocket) {
          partnerSocket.leave(pair.roomId);
          partnerSocket.emit('partner-left', { reason, isSkip });
        }
        socket.leave(pair.roomId);
        activePairs.delete(socketId);
        activePairs.delete(pair.partnerId);
      }
      io.emit('stats-update', getOnlineStats());
    }
  }

  function cleanupSecretRooms(socketId, reason = 'left') {
    secretRooms.forEach((room, roomCode) => {
      if (room.users.has(socketId)) {
        room.users.delete(socketId);
        socket.leave(roomCode);
        
        const leftProfile = userProfiles.get(socketId);

        if (room.users.size === 0) {
          secretRooms.delete(roomCode);
        } else {
          io.to(roomCode).emit('room-user-left', {
            socketId,
            leftAlias: leftProfile?.alias || 'Ghost',
            leftAvatar: leftProfile?.avatar || '👻',
            memberCount: room.users.size,
            reason
          });
        }
      }
    });
  }
});

const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'active',
    platform: 'Ghost Chat Realtime',
    hardened: true,
    targetHandleSearch: true,
    acceptRejectHandshake: true,
    squadLeaveUpdates: true,
    autoRoomNames: true,
    autoPasscodes: true,
    securityHeaders: true,
    e2eEncryption: true,
    memoryPersist: false
  });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(distPath, 'index.html'), (err) => {
    if (err) {
      res.send(`Ghost Chat Backend Running on port ${PORT}.`);
    }
  });
});

startServer(PORT);
