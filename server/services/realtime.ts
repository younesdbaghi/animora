import type { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { getDb } from '../db/database.ts';
import { loadAuthUserById } from '../middleware/auth.ts';

const JWT_SECRET = process.env.JWT_SECRET || 'animora-dev-secret-2026-change-in-prod';

let ioInstance: SocketIOServer | null = null;

function parseCookieHeader(header: string | undefined): Record<string, string> {
  if (!header) return {};
  return header.split(';').reduce<Record<string, string>>((acc, part) => {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const k = part.slice(0, idx).trim();
      const v = decodeURIComponent(part.slice(idx + 1).trim());
      acc[k] = v;
    }
    return acc;
  }, {});
}

export function initRealtimeServer(httpServer: HttpServer): SocketIOServer {
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: true,
      credentials: true,
    },
    path: '/socket.io',
  });

  io.use(async (socket, next) => {
    try {
      const cookies = parseCookieHeader(socket.handshake.headers.cookie);
      const token = cookies['animora_access'];
      if (!token) {
        return next(new Error('Unauthorized'));
      }
      const payload = jwt.verify(token, JWT_SECRET) as { sub: string; sid: string };
      const user = await loadAuthUserById(payload.sub);
      if (!user) {
        return next(new Error('Unauthorized'));
      }
      socket.data.user = user;
      next();
    } catch {
      next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user;
    if (!user) return;

    socket.join(`user:${user.id}`);
    socket.join(`role:${user.role}`);
    if (user.organizationId) {
      socket.join(`org:${user.organizationId}`);
    }

    socket.emit('realtime:connected', { userId: user.id, role: user.role });
  });

  ioInstance = io;
  return io;
}

export function getIO(): SocketIOServer | null {
  return ioInstance;
}

export interface NotificationInput {
  userId?: string | null;
  organizationId?: string | null;
  targetRole?: string | null;
  category:
    | 'BOOKING'
    | 'PAYMENT'
    | 'WELFARE'
    | 'INCIDENT'
    | 'SUPPORT'
    | 'SYSTEM'
    | 'DOCUMENT';
  title: string;
  message: string;
  link?: string;
}

export async function dispatchNotification(input: NotificationInput): Promise<{
  id: string;
  userId: string | null;
  organizationId: string | null;
  targetRole: string | null;
  category: string;
  title: string;
  message: string;
  link: string;
  isRead: boolean;
  createdAt: string;
}> {
  const db = getDb();
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const link = input.link || '/dashboard';

  await db.notifications.insertOne({
    id,
    user_id: input.userId || null,
    organization_id: input.organizationId || null,
    target_role: input.targetRole || null,
    category: input.category,
    title: input.title,
    message: input.message,
    link,
    is_read: 0,
    created_at: createdAt,
  });

  const payload = {
    id,
    userId: input.userId || null,
    organizationId: input.organizationId || null,
    targetRole: input.targetRole || null,
    category: input.category,
    title: input.title,
    message: input.message,
    link,
    isRead: false,
    createdAt,
  };

  if (ioInstance) {
    if (input.userId) {
      ioInstance.to(`user:${input.userId}`).emit('notification:new', payload);
    }
    if (input.organizationId) {
      ioInstance.to(`org:${input.organizationId}`).emit('notification:new', payload);
    }
    if (input.targetRole) {
      ioInstance.to(`role:${input.targetRole}`).emit('notification:new', payload);
    }
  }

  return payload;
}
