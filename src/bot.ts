import 'dotenv/config';
import { Bot, Keyboard } from 'grammy';
import { bikeNumberPattern } from '../shared/bike-number';

const token = process.env.BOT_TOKEN;
if (!token) throw new Error('Set BOT_TOKEN in .env');

export const bot = new Bot(token);

await bot.api.setMyCommands([
  { command: 'start', description: 'Открыть меню и начать работу' },
]);

const maxPairs = 30;
const maxMessageLength = 4096;
const timestampFormatter = new Intl.DateTimeFormat('ru-RU', {
  timeZone: 'Europe/Moscow',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function formatTimestamp(date: Date) {
  const parts = Object.fromEntries(
    timestampFormatter
      .formatToParts(date)
      .map(({ type, value }) => [type, value]),
  );
  return `Дата: ${parts.day}.${parts.month}.${parts.year}\nВремя: ${parts.hour}:${parts.minute}`;
}

function miniAppKeyboard() {
  const url = process.env.WEB_APP_URL;
  if (!url || !URL.canParse(url) || new URL(url).protocol !== 'https:') {
    throw new Error('Set WEB_APP_URL to your HTTPS Mini App address');
  }

  return new Keyboard().webApp('Открыть приложение', url).resized();
}

bot.command('start', async (ctx) => {
  if (ctx.chat.type !== 'private') {
    await ctx.reply(
      'Откройте бота в личном чате, чтобы начать замену батарей.',
    );
    return;
  }

  await ctx.reply('Нажмите кнопку, чтобы открыть приложение и начать работу.', {
    reply_markup: miniAppKeyboard(),
  });
});

bot.on('message:web_app_data', async (ctx) => {
  try {
    const raw = ctx.message.web_app_data.data;
    if (raw.length > maxMessageLength) throw new Error('Summary is too large');

    const data: unknown = JSON.parse(raw);
    if (
      data &&
      typeof data === 'object' &&
      'type' in data &&
      data.type === 'bikes-summary'
    ) {
      const bikes = 'bikes' in data ? data.bikes : undefined;
      if (
        !Array.isArray(bikes) ||
        !bikes.length ||
        !bikes.every(
          (bike: unknown) =>
            typeof bike === 'string' && bikeNumberPattern.test(bike),
        )
      ) {
        throw new Error('Invalid bike list');
      }

      const report = [
        `Запись байков завершена (${bikes.length})`,
        '',
        ...bikes,
        '',
        formatTimestamp(new Date()),
      ].join('\n');
      if (report.length > maxMessageLength)
        throw new Error('Formatted summary is too large');

      await ctx.reply(report, { reply_markup: miniAppKeyboard() });
      return;
    }

    if (
      data &&
      typeof data === 'object' &&
      'type' in data &&
      data.type === 'count-summary'
    ) {
      const summary = data as Record<string, unknown>;
      const fields = [
        ['Новые рабочие', 'newWorking'],
        ['Старые рабочие', 'oldWorking'],
        ['Новые брак', 'newDefective'],
        ['Старые брак', 'oldDefective'],
      ] as const;
      const values = fields.map(([, key]) => {
        const value = summary[key];
        if (
          typeof value !== 'number' ||
          !Number.isSafeInteger(value) ||
          value < 0
        ) {
          throw new Error('Invalid battery count');
        }
        return value;
      });
      const report = [
        'Подсчет батарей завершен:',
        '',
        ...fields.map(([label], index) => `${label} – ${values[index]}`),
        '',
        formatTimestamp(new Date()),
      ].join('\n');
      await ctx.reply(report);
      await ctx.reply('Передайте информацию о подсчете диспетчеру.', {
        reply_markup: miniAppKeyboard(),
      });
      return;
    }

    if (
      !data ||
      typeof data !== 'object' ||
      !('type' in data) ||
      data.type !== 'replacement-summary' ||
      !('pairs' in data)
    ) {
      throw new Error('Invalid summary');
    }

    const pairs = data.pairs;
    if (
      !Array.isArray(pairs) ||
      pairs.length === 0 ||
      pairs.length > maxPairs
    ) {
      throw new Error('Invalid pair count');
    }

    const validPairs = pairs.map((pair: unknown) => {
      if (
        !pair ||
        typeof pair !== 'object' ||
        !('battery' in pair) ||
        !('bike' in pair)
      ) {
        throw new Error('Invalid pair');
      }

      const battery = pair.battery;
      const bike = pair.bike;
      if (
        typeof battery !== 'string' ||
        typeof bike !== 'string' ||
        !battery.trim() ||
        !bike.trim() ||
        battery.length > 128 ||
        bike.length > 128
      ) {
        throw new Error('Invalid pair values');
      }

      return { battery: battery.trim(), bike: bike.trim() };
    });

    let report = 'Замена батарей завершена:\n\n';
    const entities: { type: 'code'; offset: number; length: number }[] = [];
    validPairs.forEach((pair, index) => {
      if (index > 0) report += '\n';
      report += `${index + 1}. `;

      const bikeOffset = report.length;
      report += pair.bike;
      entities.push({
        type: 'code',
        offset: bikeOffset,
        length: pair.bike.length,
      });

      report += ' – ';
      const batteryOffset = report.length;
      report += pair.battery;
      entities.push({
        type: 'code',
        offset: batteryOffset,
        length: pair.battery.length,
      });
    });
    report += `\n\n${formatTimestamp(new Date())}`;
    if (report.length > maxMessageLength)
      throw new Error('Formatted summary is too large');

    await ctx.reply(report, { entities });
    await ctx.reply('Передайте информацию о замене диспетчеру.', {
      reply_markup: miniAppKeyboard(),
    });
  } catch (error) {
    console.error('Could not process Mini App summary:', error);
    await ctx.reply(
      'Не удалось принять список. Откройте приложение через /start и попробуйте снова.',
    );
  }
});

bot.catch((error) => console.error('Bot error:', error));
