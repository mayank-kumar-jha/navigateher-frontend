import { io } from 'socket.io-client';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:8080';
let socket = null;

export const connectSocket = (token) => {
  if (socket) socket.disconnect();
  socket = io(BACKEND_URL, {
    reconnectionAttempts: 5,
    transports: ['websocket'],
    // auth: { token } // Optional: send token for handshake auth
  });
  socket.on('connect', () => console.log('[Socket] Connected:', socket.id));
  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => socket;

// --- Emitters ---
export const emitDriverOnline = (uid, location) => {
  if (socket) socket.emit('driver_online', { uid, location });
};

export const emitUpdateLocation = (uid, location) => {
  if (socket) socket.emit('update_location', { uid, location });
};

export const emitDriverOffline = () => {
  if (socket) socket.emit('driver_offline');
};

export const emitRiderLooking = (uid, location, destination) => {
  if (socket) socket.emit('start_looking_for_match', { uid, location, destination });
};