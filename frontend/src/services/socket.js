import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5005';

let socket = null;

export const getSocket = () => {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: false,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });
  }
  return socket;
};

export const connectSocket = (userId) => {
  const socketInstance = getSocket();
  if (!socketInstance.connected) {
    socketInstance.connect();
    socketInstance.emit('register-user', userId);
    console.log(`Socket connected & user registered: ${userId}`);
  }
  return socketInstance;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    console.log('Socket disconnected');
  }
};
