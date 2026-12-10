import 'dotenv/config';
import { Bot, Keyboard } from 'grammy';

const token = process.env.BOT_TOKEN;
if (!token) throw new Error('Set BOT_TOKEN in .env');

const bot = new Bot(token);
const maxPairs = 30;
const maxMessageLength = 4096;

function miniAppKeyboard() {
  const url = process.env.WEB_APP_URL;
  if (!url || !URL.canParse(url) || new URL(url).protocol !== 'https:') {
    throw new Error('Set WEB_APP_URL to your HTTPS Mini App address');
  }

  return new Keyboard().webApp('Открыть сканер батарей', url).resized();
}

bot.command('start', async (ctx) => {
  if (ctx.chat.type !== 'private') {
    await ctx.reply('Откройте бота в личном чате, чтобы начать замену батарей.');
    return;
  }

  await ctx.reply(
    'Нажмите кнопку, чтобы отсканировать QR батареи, ввести номер байка и собрать список замен.',
    { reply_markup: miniAppKeyboard() },
  );
});

bot.on('message:web_app_data', async (ctx) => {
  try {
    const raw = ctx.message.web_app_data.data;
    if (raw.length > maxMessageLength) throw new Error('Summary is too large');

    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object' || !('type' in data) || data.type !== 'replacement-summary' || !('pairs' in data)) {
      throw new Error('Invalid summary');
    }

    const pairs = data.pairs;
    if (!Array.isArray(pairs) || pairs.length === 0 || pairs.length > maxPairs) {
      throw new Error('Invalid pair count');
    }

    const validPairs = pairs.map((pair: unknown) => {
      if (!pair || typeof pair !== 'object' || !('battery' in pair) || !('bike' in pair)) {
        throw new Error('Invalid pair');
      }

      const battery = pair.battery;
      const bike = pair.bike;
      if (
        typeof battery !== 'string' || typeof bike !== 'string' ||
        !battery.trim() || !bike.trim() || battery.length > 128 || bike.length > 128
      ) {
        throw new Error('Invalid pair values');
      }

      return { battery: battery.trim(), bike: bike.trim() };
    });

    const report = [
      'Замена батарей завершена',
      '',
      ...validPairs.map((pair, index) => `${index + 1}. Батарея: ${pair.battery} — байк: ${pair.bike}`),
    ].join('\n');
    if (report.length > maxMessageLength) throw new Error('Formatted summary is too large');

    await ctx.reply(report);
    await ctx.reply('Можно начать новую замену:', { reply_markup: miniAppKeyboard() });
  } catch (error) {
    console.error('Could not process Mini App summary:', error);
    await ctx.reply('Не удалось принять список. Откройте приложение через /start и попробуйте снова.');
  }
});

bot.command('cancel', async (ctx) => {
  await ctx.reply('Список замен хранится только в открытом приложении. Нажмите /start, чтобы начать заново.', {
    reply_markup: { remove_keyboard: true },
  });
});

bot.catch((error) => console.error('Bot error:', error));
bot.start();
console.log('Battery replacement bot is running');
