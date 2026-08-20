import { io } from 'socket.io-client';

let socket = null;
const listeners = new Map();

/**
 * Initialize or get the client-side Socket.IO instance
 */
export const getSocket = () => {
  if (!socket) {
    const token = localStorage.getItem('token');
    socket = io('https://eco-chain.onrender.com', {
      auth: { token },
      query: { token },
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
    });

    socket.on('connect', () => {
      console.log('⚡ Connected to E-WasteTrack real-time stream');
    });

    socket.on('disconnect', () => {
      console.log('⚡ Disconnected from real-time stream. Operating in REST offline/polling mode');
    });

    socket.on('connect_error', (err) => {
      console.warn('[Realtime Connection Warning]:', err.message);
    });
  }
  return socket;
};

/**
 * Subscribe to real-time events.
 *
 * @param {string} eventName
 * @param {Function} callback
 * @returns {Function} Unsubscribe cleanup function
 */
export const subscribeToRealtimeEvent = (eventName, callback) => {
  const s = getSocket();
  if (!s) return () => {};

  s.on(eventName, callback);

  return () => {
    s.off(eventName, callback);
  };
};

/**
 * Reset socket connection (e.g. on login/logout)
 */
export const resetSocketConnection = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
