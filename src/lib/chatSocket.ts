import { io, type Socket } from 'socket.io-client';
import { tokenStore } from './api';
import { SOCKET_BASE } from './uncleteepediaSocket';

type ChatEventHandler = (payload: any) => void;

const handlers = new Map<string, Set<ChatEventHandler>>();
let socket: Socket | null = null;
let socketToken: string | null = null;

const dispatch = (event: string, payload: any) => {
  for (const handler of handlers.get(event) ?? []) {
    try {
      handler(payload);
    } catch {
      /* listener errors must not break the socket bridge */
    }
  }
};

export const subscribeChatEvent = (event: string, handler: ChatEventHandler) => {
  const set = handlers.get(event) ?? new Set<ChatEventHandler>();
  set.add(handler);
  handlers.set(event, set);
  return () => {
    set.delete(handler);
    if (!set.size) handlers.delete(event);
  };
};

/** One shared Socket.IO connection to the /chat namespace per browser tab. */
export const ensureChatSocket = () => {
  const token = tokenStore.get();
  if (!token) return null;
  if (socket && socketToken === token) {
    if (!socket.connected) socket.connect();
    return socket;
  }
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
  }
  socketToken = token;
  socket = io(`${SOCKET_BASE}/chat`, {
    path: '/socket.io',
    transports: ['websocket', 'polling'],
    withCredentials: true,
    auth: { token },
    reconnection: true,
    reconnectionAttempts: 20,
    reconnectionDelayMax: 5000,
  });
  socket.onAny((event: string, payload: any) => dispatch(event, payload));
  return socket;
};

export const disconnectChatSocket = () => {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
  }
  socket = null;
  socketToken = null;
};
