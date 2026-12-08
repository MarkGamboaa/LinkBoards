import 'dotenv/config';
import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from './generated/prisma/client.ts';
import { buildApp } from './app.js';

const port = Number(process.env.PORT || 3001);
const databaseUrl = process.env.DATABASE_URL;
const firebaseProjectId = process.env.FIREBASE_PROJECT_ID || 'linkboard-5af54';

if (!databaseUrl) throw new Error('DATABASE_URL is required.');
const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON
  ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)
  : null;
const firebaseApp = getApps()[0] || initializeApp({
  credential: serviceAccount ? cert(serviceAccount) : applicationDefault(),
  projectId: firebaseProjectId,
});

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

const app = await buildApp({
  prisma,
  verifyIdToken: (token) => getAuth(firebaseApp).verifyIdToken(token),
});

try {
  await prisma.$connect();
  await app.listen({ port, host: '0.0.0.0' });
  app.log.info(`LinkBoard API listening on port ${port}`);
} catch (error) {
  app.log.error(error);
  await prisma.$disconnect();
  process.exit(1);
}

const shutdown = async () => {
  await app.close();
  await prisma.$disconnect();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
