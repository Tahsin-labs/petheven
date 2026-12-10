import { Server } from 'http';
import app from './app.js';
import { env } from './config/env.js';
import { cleanupPendingOrders } from './jobs/cleanupPendingOrders.js';
import { prisma } from './lib/prisma.js';

let server: Server;
let cleanupTimer: NodeJS.Timeout | undefined;

const startServer = async (): Promise<void> => {
  try {
    if (env.DATABASE_URL) {
      await prisma.$connect();
      console.log('Database connected');
    } else {
      console.warn('DATABASE_URL is not set; skipping database connection');
    }

    server = app.listen(env.PORT, () => {
      console.log(`Server running on http://localhost:${env.PORT}`);
    });

    cleanupTimer = setInterval(() => {
      void cleanupPendingOrders(30).catch((err) =>
        console.error('Pending order cleanup error:', err)
      );
    }, 10 * 60 * 1000);
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

const shutdown = async (signal: string): Promise<void> => {
  console.log(`${signal} received. Shutting down gracefully...`);
  if (cleanupTimer) clearInterval(cleanupTimer);
  if (server) {
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  } else {
    await prisma.$disconnect();
    process.exit(0);
  }
};

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

void startServer();
