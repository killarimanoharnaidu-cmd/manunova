import 'dotenv/config';
import { resolveChatProviders } from './providers';

const bool = (v: string | undefined) => (v ?? '').toLowerCase() === 'true' || v === '1';

export const config = {
  port: Number(process.env.PORT || 3000),
  jwtSecret: process.env.AUTH_SECRET || process.env.JWT_SECRET || 'nova-dev-secret-change-me',
  databaseUrl: process.env.DATABASE_URL || '',
  sqliteFile: process.env.SQLITE_FILE || 'data/nova.sqlite',
  adminUsername: process.env.ADMIN_USERNAME || 'manu',
  adminPassword: process.env.ADMIN_PASSWORD || 'mokshitha@123',
  adminEmail: process.env.ADMIN_EMAIL || 'admin@novaenglish.ai',
  ai: {
    apiKey: process.env.AI_API_KEY || process.env.OPENAI_API_KEY || '',
    baseUrl: (process.env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
    model: process.env.AI_MODEL || 'gpt-4o-mini',
    speechModel: process.env.AI_SPEECH_MODEL || 'whisper-1',
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || '',
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
  },
  payments: {
    stripeKey: process.env.STRIPE_SECRET_KEY || '',
    stripePriceId: process.env.STRIPE_PRICE_ID || '',
    enabled: bool(process.env.PAYMENTS_ENABLED),
  },
  freeLimits: {
    aiMessagesPerDay: Number(process.env.FREE_AI_MESSAGES_PER_DAY || 25),
    speakingPerDay: Number(process.env.FREE_SPEAKING_PER_DAY || 6),
  },
};

/** True when at least one supported AI provider has credentials. */
export const aiConfigured = () => resolveChatProviders().length > 0;
export const googleConfigured = () => Boolean(config.google.clientId && config.google.clientSecret);
