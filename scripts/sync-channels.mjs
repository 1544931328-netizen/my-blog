// 只同步今日头条：走公开主页的 feed 接口，不需要登录。
// 失败时保留旧数据，不覆盖。

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_FILE = path.join(ROOT, 'data', 'channels.json');
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0';

const log = (...args) => console.log(`[${new Date().toISOString()}]`, ...args);

function ymd(unixSeconds) {
  if (!unixSeconds) return '';
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(unixSeconds * 1000));
}

async function fetchToutiao(profileUrl) {
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
    args: ['--disable-blink-features=AutomationControlled'],
  });
  try {
    const context = await browser.newContext({
      locale: 'zh-CN',
      timezoneId: 'Asia/Shanghai',
      userAgent: UA,
      viewport: { width: 1366, height: 900 },
    });
    const page = await context.newPage();
    let payload = null;
    page.on('response', async (res) => {
      if (payload || !res.url().includes('api/pc/list/user/feed')) return;
      try {
        payload = await res.json();
      } catch {
        /* 忽略非 JSON 响应 */
      }
    });
    await page.goto(profileUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
    for (let i = 0; i < 25 && !payload; i += 1) await page.waitForTimeout(1000);
    if (!payload || !Array.isArray(payload.data)) throw new Error('头条接口没有返回内容');
    return payload.data
      .filter((it) => it && it.title && it.group_id && it.source === '裘维瀚')
      .map((it) => ({
        title: String(it.title).trim(),
        date: ymd(it.publish_time || it.behot_time),
        url: `https://www.toutiao.com/article/${it.group_id}/`,
      }))
      .filter((it) => it.title && it.date)
      .slice(0, 8);
  } finally {
    await browser.close().catch(() => {});
  }
}

async function main() {
  const dry = process.argv.includes('--dry');
  const data = JSON.parse(await fs.readFile(DATA_FILE, 'utf8'));
  const channel = data.channels.find((c) => c.key === 'toutiao');
  if (!channel?.profileUrl) throw new Error('channels.json 里没有头条 profileUrl');

  try {
    const items = await fetchToutiao(channel.profileUrl);
    channel.items = items;
    if (items[0]) {
      channel.links = [
        { label: '读最新一篇', url: items[0].url },
        ...(channel.links || []).filter((l) => l.label !== '读最新一篇'),
      ];
    }
    data.recent = items.slice(0, 6).map((it) => ({ ...it, source: '今日头条' }));
    data.updated = ymd(Math.floor(Date.now() / 1000));
    log('头条', items.length, '条，最新：', items[0]?.title || '无');
  } catch (err) {
    log('头条失败，保留旧数据：', err.message);
    process.exitCode = 1;
    return;
  }

  if (dry) {
    console.log(JSON.stringify(data.recent, null, 2));
    return;
  }
  await fs.writeFile(DATA_FILE, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  log('写入完成，最近：', data.recent.map((r) => `${r.date} ${r.title}`).join(' | '));
}

main().catch((err) => {
  console.error('同步失败：', err);
  process.exitCode = 1;
});
