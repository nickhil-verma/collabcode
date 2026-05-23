# Real-Time Yjs Collaborative Editor Backend Server

This is a high-performance, lightweight, real-time WebSocket backend tailored specifically for collaborative coding workspaces using Yjs (CRDT synchronization engine).

## Features
- **Yjs State Synchronization**: Fully integrates `y-websocket` to manage operational transforms, document merging, and client synchronization states automatically.
- **Express + ws**: Lightweight HTTP framework combined with high-performance native WebSockets.
- **Health Verification**: Dedicated `/health` route for health validation, making it cloud-deployable on platform engines like Railway, Render, Fly.io, and Docker.
- **Cross-Origin Support**: Pre-configured CORS policies ensuring seamless communication with local and deployed React/Next.js client frontends.

---

## Getting Started

### Prerequisites
Make sure you have [Node.js](https://nodejs.org/) installed (v18.0.0 or higher recommended).

### 1. Install Dependencies
Open your terminal in the `backend` folder and run:
```bash
npm install
```

### 2. Start the Server
Start the server in development or production mode using:
```bash
npm start
```

By default, the server runs on port `8080` (or the port defined via the `PORT` environment variable).

### 3. Verify Health Check
Open your browser and navigate to:
```
http://localhost:8080/health
```
You should receive a `200 OK` response:
```json
{
  "status": "healthy",
  "uptime": 12.34,
  "timestamp": "2026-05-22T14:24:00.000Z"
}
```

---

## WebSocket URL
Clients can connect to rooms by pointing their standard WebSocket providers at:
```
ws://localhost:8080/room-id-here
```
Where `room-id-here` is the dynamic workspace room key.
