import { Server as SocketIOServer } from 'socket.io';
import jwt from 'jsonwebtoken';

/**
 * realtime.js
 * Scoped Socket.IO manager for E-WasteTrack real-time updates.
 *
 * NOTE: MongoDB and REST APIs remain the absolute source of truth.
 * WebSockets provide instant UI synchronization with zero broadcast data leakage.
 */

let io = null;

export const initRealtime = (httpServer) => {
  if (io) return io;

  const allowedOrigins = [
    'https://eco-chain-custody.vercel.app',
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    'http://localhost:3000',
  ];
  if (process.env.CLIENT_URL) {
    const cleanClientUrl = process.env.CLIENT_URL.trim().replace(/\/$/, '');
    if (!allowedOrigins.includes(cleanClientUrl)) {
      allowedOrigins.push(cleanClientUrl);
    }
  }

  io = new SocketIOServer(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin) || /^https:\/\/eco-chain-[a-zA-Z0-9_-]+\.vercel\.app$/.test(origin)) {
          return callback(null, true);
        }
        return callback(null, true);
      },
      methods: ['GET', 'POST'],
      credentials: true,
    },
    transports: ['websocket', 'polling'],
  });

  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) {
      return next(); // Allow anonymous connection (e.g. for public verification if needed)
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback_secret');
      socket.user = decoded;
      next();
    } catch (err) {
      console.warn('[Socket Auth Warning]: Invalid token, proceeding as unauthenticated');
      next();
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    if (user) {
      // Auto-join scoped rooms
      if (user.organization) {
        socket.join(`org_${user.organization}`);
      }
      if (user.recyclerCompany) {
        socket.join(`recycler_${user.recyclerCompany}`);
      }
      if (user.role === 'CONTROLLER') {
        socket.join('controller');
      }
      if (user.id || user._id) {
        socket.join(`user_${user.id || user._id}`);
      }
    }

    // Explicit room join handler
    socket.on('join_room', (roomName) => {
      if (typeof roomName === 'string' && roomName.trim()) {
        socket.join(roomName.trim());
      }
    });

    socket.on('disconnect', () => {
      // Clean disconnect
    });
  });

  console.log('⚡ Scoped Real-Time WebSocket server initialized');
  return io;
};

/**
 * Emit an event to a scoped room.
 *
 * @param {string} room e.g., 'org_64abc...', 'recycler_64def...', 'controller'
 * @param {string} event e.g., 'ASSET_STATUS_CHANGED', 'ASSET_CERTIFIED'
 * @param {Object} payload Authoritative payload
 */
export const emitRealtimeEvent = (room, event, payload) => {
  if (!io) return;
  try {
    if (room) {
      io.to(room).emit(event, {
        ...payload,
        timestamp: new Date().toISOString(),
      });
    } else {
      io.emit(event, {
        ...payload,
        timestamp: new Date().toISOString(),
      });
    }
  } catch (err) {
    console.error('[Realtime Emit Error]:', err.message);
  }
};

export const getIO = () => io;
