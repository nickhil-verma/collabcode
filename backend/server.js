const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const { setupWSConnection } = require('y-websocket/bin/utils');

const app = express();
const port = process.env.PORT || 8080;

// Enable Basic CORS settings
app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  if (req.method === 'OPTIONS') {
    return res.sendStatus(200);
  }
  next();
});

// Critical health check endpoint for production deployment triggers
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    uptime: process.uptime(),
    timestamp: new Date().toISOString()
  });
});

// Instantiate the standard native HTTP server
const server = http.createServer(app);

// Instantiate a native WebSocket server without binding to direct ports yet (delegated via upgrade)
const wss = new WebSocket.Server({ noServer: true });

// Handle WebSocket connections using standard Yjs connection setup
wss.on('connection', (ws, req) => {
  console.log(`[YJS-SERVER] New collaborator connected. Room/Doc: ${req.url}`);
  
  ws.on('close', () => {
    console.log('[YJS-SERVER] Collaborator disconnected');
  });

  ws.on('error', (error) => {
    console.error('[YJS-SERVER] WebSocket Connection error:', error);
  });
});

// Upgrade listener to intercept connection upgrade requests
server.on('upgrade', (request, socket, head) => {
  // Delegate the upgrade request to the WebSocket server
  wss.handleUpgrade(request, socket, head, (ws) => {
    // Intercept client streams and wire Yjs CRDT synchronization streams automatically
    setupWSConnection(ws, request);
    wss.emit('connection', ws, request);
  });
});

// Listen on all network interfaces ('0.0.0.0') for cloud container compatibility
server.listen(port, '0.0.0.0', () => {
  console.log('==================================================');
  console.log(`🚀 Collaborative Coding Server initialized successfully`);
  console.log(`🌍 Address: http://0.0.0.0:${port}`);
  console.log(`🩺 Health: http://0.0.0.0:${port}/health`);
  console.log(`🔗 WS Entry: ws://0.0.0.0:${port}`);
  console.log('==================================================');
});
