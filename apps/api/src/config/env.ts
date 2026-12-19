import { config } from 'dotenv';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

config({ path: resolve(dirname(fileURLToPath(import.meta.url)), '../../../../.env') });

const blankToUndefined = (value: unknown) => (typeof value === 'string' && !value.trim() ? undefined : value);

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  API_BASE_URL: z.string().url().default('http://localhost:4000'),
  WEB_ORIGIN: z.string().url().default('http://localhost:3000'),
  ADMIN_ORIGIN: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z.string().url().refine((value) => value.startsWith('mysql://') || value.startsWith('mysql2://'), 'DATABASE_URL must use the MySQL protocol'),
  SESSION_COOKIE_NAME: z.string().min(1).default('vsmedu_admin_session'),
  SESSION_TTL_HOURS: z.coerce.number().int().min(1).max(168).default(12),
  COOKIE_SECURE: z.stringbool().default(false),
  TRUST_PROXY: z.stringbool().default(false),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  // Admissions CRM (ExtraaEdge) webhook of each form. A form's leads are sent only when its webhook is set.
  CRM_WEBHOOK_ENQUIRE: z.preprocess(blankToUndefined, z.string().trim().pipe(z.url()).optional()),
  CRM_WEBHOOK_POPUP: z.preprocess(blankToUndefined, z.string().trim().pipe(z.url()).optional()),
  CRM_WEBHOOK_PLACEMENT: z.preprocess(blankToUndefined, z.string().trim().pipe(z.url()).optional()),
  SEED_ADMIN_EMAIL: z.email().default('admin@vsmedu.local'),
  SEED_ADMIN_PASSWORD: z.string().min(12).default('ChangeThisPassword!123'),
}).superRefine((value, ctx) => {
  if (value.NODE_ENV === 'production') {
    for (const key of ['CRM_WEBHOOK_ENQUIRE', 'CRM_WEBHOOK_POPUP', 'CRM_WEBHOOK_PLACEMENT'] as const) {
      if (value[key] && !value[key].startsWith('https://')) ctx.addIssue({ code: 'custom', path: [key], message: `${key} must use HTTPS` });
    }
    if (!value.COOKIE_SECURE) ctx.addIssue({ code: 'custom', path: ['COOKIE_SECURE'], message: 'COOKIE_SECURE must be true in production' });
    if (value.SEED_ADMIN_PASSWORD === 'ChangeThisPassword!123') ctx.addIssue({ code: 'custom', path: ['SEED_ADMIN_PASSWORD'], message: 'Set a unique seed password in production' });
    if (![value.API_BASE_URL, value.WEB_ORIGIN, value.ADMIN_ORIGIN].every((url) => url.startsWith('https://'))) ctx.addIssue({ code: 'custom', path: ['API_BASE_URL'], message: 'Production origins must use HTTPS' });
  }
});

export type AppEnv = z.infer<typeof EnvSchema>;

export function parseEnv(input: NodeJS.ProcessEnv = process.env): AppEnv {
  return EnvSchema.parse(input);
}

export const env = parseEnv();

// Vite falls back from port 5173 when another local dev server already owns it.
// Keep that known fallback trusted during development only; production stays
// restricted to the explicitly configured origins.
export const trustedOrigins = new Set([
  env.WEB_ORIGIN,
  env.ADMIN_ORIGIN,
  ...(env.NODE_ENV === 'development'
    ? ['http://localhost:5174', 'http://127.0.0.1:5173', 'http://127.0.0.1:5174']
    : []),
]);
