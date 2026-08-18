<div align="center">

```
   ██████╗ ██╗  ██╗██████╗ ███████╗████████╗     ██████╗██╗  ██╗██████╗ ████████╗
  ██╔════╝ ██║  ██║██╔══██╗██╔════╝╚══██╔══╝    ██╔════╝██║  ██║██╔══██╗╚══██╔══╝
  ██║  ███╗███████║██║  ██║███████╗   ██║       ██║     ███████║███████║   ██║   
  ██║   ██║██╔══██║██║  ██║╚════██║   ██║       ██║     ██╔══██║██╔══██║   ██║   
  ╚██████╔╝██║  ██║██████╔╝███████║   ██║       ╚██████╗██║  ██║██║  ██║   ██║   
   ╚═════╝ ╚═╝  ╚═╝╚═════╝ ╚══════╝   ╚═╝        ╚═════╝╚═╝  ╚═╝╚═╝  ╚═╝   ╚═╝   
```

### 👻 GHOST CHAT // ZERO-TRACE EPHEMERAL COMMUNICATION PROTOCOL

[![Architect](https://img.shields.io/badge/ARCHITECT-ABHI-f59e0b?style=for-the-badge&logo=matrix&logoColor=black)](https://github.com/)
[![Encryption](https://img.shields.io/badge/CRYPTOGRAPHY-256--BIT%20AES--GCM-a855f7?style=for-the-badge&logo=shields.io)](https://github.com/)
[![Zero-Persistence](https://img.shields.io/badge/DATA-ZERO%20RAM%20PERSISTENCE-06b6d4?style=for-the-badge&logo=speedtest)](https://github.com/)
[![Security](https://img.shields.io/badge/SECURITY-CSP%20%2B%20RATE%20LIMITED-ec4899?style=for-the-badge&logo=shield)](https://github.com/)

> **⚡ CREATED & ARCHITECTED BY ABHI // CYBER OPERATOR**  
> *Access Level: Root System Control // Zero Trace Ephemeral Mesh*

---

</div>

## 🌌 SYSTEM OVERVIEW

**Ghost Chat** is an ultra-private, hacker-vibe anonymous platform architected by **Abhi**. Built on **Node.js, Express, Socket.io, React, Tailwind CSS**, and native browser **WebCrypto AES-256-GCM**, the platform operates as a zero-knowledge blind relay operator.

> [!IMPORTANT]
> **Zero Data Footprint**: Messages are encrypted in client RAM before transmission. The backend server holds **zero decryption keys** and logs zero IP addresses or user metadata. When a room ends, all data in RAM is permanently wiped.

---

## ⚡ CORE ENCOUNTER MODES

```
+---------------------------------------------------------------------------------------------------+
| ⚡ SPEED GHOSTING (1-on-1)  | Auto-match online strangers OR search direct handles with Accept/Decline.|
| 👻 4-GHOST CIRCLE (Squad)    | 4 strangers paired in an E2EE mesh with a 3-min master auto-nuke timer.   |
| 🔒 SECRET SANCTUARY          | Rooms with auto-generated cryptic names & auto 4-digit PIN passcodes.      |
+---------------------------------------------------------------------------------------------------+
```

### 1. ⚡ Speed Ghosting (1-on-1 Encounters)
- **Auto-Find Stranger**: Instant matchmaking with active online strangers.
- **Target Handle Search**: Type a specific Ghost handle (e.g. `Phantom-892`) to send a direct invitation.
- **Accept / Reject Handshake**: Target receives a real-time 15-second decision modal to **[ Accept ⚡ ]** or **[ Decline 🚫 ]**.

### 2. 👻 4-Ghost Phantom Circle (4-Party Squad)
- 4 strangers paired into an encrypted room with assigned codenames (`Phantom Alpha 👻`, `Spectre Beta 👾`, `Mirage Gamma 👽`, `Cipher Delta 💀`).
- **Master Auto-Vaporize Countdown (`03:00`)**: When time expires, all 4 clients are disconnected simultaneously and the room vanishes like it never existed.
- **Dynamic Presence Header**: If any participant leaves, their avatar dims to grayscale with a red `X` badge, and an in-chat system alert is broadcast.

### 3. 🔒 Secret Passcode Sanctuary
- **Auto-Generated Cryptic Names**: Generates titles like `PHANTOM-SANCTUARY-842` or `CYBER-SPECTRE-109`.
- **Auto-Generated PINs**: Generates 4-digit lock passcodes (e.g. `4819`).
- **1-Click Shareable Invite**: One tap copies full room credentials to clipboard.

---

## 🛡️ SECURITY & PRIVACY SPECIFICATION

| Protection Layer | Implementation Mechanism |
| :--- | :--- |
| **End-to-End Encryption** | WebCrypto API 256-bit AES-GCM with PBKDF2 (100,000 SHA-256 iterations) and unique 96-bit random IVs per message. |
| **Zero-Knowledge Relay** | Backend server receives ciphertext payloads only. Server memory holds zero private keys. |
| **HTTP Security Headers** | Strict `Content-Security-Policy`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`. |
| **Anti-DDoS / Rate Limiting** | Max 10 socket messages/sec per client. Max 5MB image limit. Max 1MB voice clip limit. |
| **Memory Auto-Purge** | Client RAM scrubbed on window `beforeunload`, `pagehide`, or Panic Vaporize button click. |
| **Blur-to-Reveal Media** | Ephemeral images covered in a ghost blur until tapped; auto-burns 5 seconds after viewing. |

---

## 🚀 QUICK START & INSTALLATION

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

### Installation Commands
```bash
# 1. Initialize Neural Workspace
git clone https://github.com/YOUR_GITHUB_USERNAME/Ghost_chat.git
cd Ghost_chat


# 2. Install dependencies
npm install

# 3. Start Backend Server
node server.js

# 4. Or start Vite Dev Server
npx vite --port 5173
```

Access the interface in your browser:
- **Frontend App**: `http://localhost:5173/`
- **Backend API & Server**: `http://localhost:3002/`

---

## 📡 SOCKET EVENT PROTOCOL MAP

```
Client                                  Server
  |                                        |
  |--- set-profile ({ alias, avatar }) --->|
  |--- find-stranger --------------------->| (Queue 2-player match)
  |--- find-squad ------------------------>| (Queue 4-ghost circle)
  |--- request-direct-match (handle) ------>| (Search online ghost)
  |<-- incoming-encounter-request ---------| (Accept/Decline popup)
  |--- respond-encounter-request --------->|
  |<-- stranger-matched / squad-matched ---| (Room initialized with E2EE key)
  |--- send-message (encryptedPayload) --->| (Zero-knowledge relay)
  |--- vaporize-panic -------------------->| (Instant wipe & disconnect)
```

---

## 📜 SCI-FI DISCLAIMER

```
"Ghost Chat operates strictly in transient RAM memory.
 The moment a connection breaks, all data dissolves into the digital void.
 No records exist. No traces remain. You were never here."
```

<br/>

<div align="center">

```
===================================================================
 ⚡ SYSTEM ARCHITECT: ABHI // ROOT CYBER OPERATOR ⚡
 [ ACCESS LEVEL: SYSTEM ROOT ] // DESIGNED & DEVELOPED BY ABHI
===================================================================
```

  <sub>Built for absolute privacy. Zero logs. Zero compromise.</sub>
</div>
