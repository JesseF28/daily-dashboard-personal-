import { env } from 'cloudflare:workers';

export function isStandalone() {
  return (env as any).DAILY_LIFE_RUNTIME === 'standalone';
}
export function runtimeInfo() {
  return { mode: isStandalone() ? 'standalone' : 'hosted', syncAvailable: !isStandalone(), calendarWritebackAvailable: !isStandalone() };
}
