import { webhookCallback } from 'grammy';
import { bot } from '../src/bot.js';

const secretToken = process.env.TELEGRAM_WEBHOOK_SECRET;
if (!secretToken) {
  throw new Error(
    'Set TELEGRAM_WEBHOOK_SECRET in Vercel environment variables',
  );
}

export default webhookCallback(bot, 'https', { secretToken });
