// 把三个平台的新内容抓回 data/channels.json。
// 头条走公开主页；抖音走公开主页（需要先填 profileUrl）；公众号暂时保留手工最新一篇。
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

async function withBrowser(fn) {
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
    return await fn(context);
  } finally {
    await browser.close().catch(() => {});
  }
}

async function fetchToutiao(profileUrl) {
  return withBrowser(async (context) => {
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
      .filter((it) => it && it.title && it.group_id)
      .map((it) => ({
        title: String(it.title).trim(),
        date: ymd(it.publish_time || it.behot_time),
        url: `https://www.toutiao.com/article/${it.group_id}/`,
      }))
      .filter((it) => it.title && it.date)
      .slice(0, 8);
  });
}

async function fetchDouyin(profileUrl) {
  return withBrowser(async (context) => {
    const page = await context.newPage();
    let payload = null;
    page.on('response', async (res) => {
      const url = res.url();
      if (payload || !url.includes('aweme/v1/web/aweme/post')) return;
      try {
        payload = await res.json();
      } catch {
        /* 忽略 */
      }
    });
    await page.goto(profileUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
    for (let i = 0; i < 25 && !payload; i += 1) await page.waitForTimeout(1000);
    if (!payload || !Array.isArray(payload.aweme_list)) throw new Error('抖音接口没有返回作品');
    return payload.aweme_list
      .map((it) => ({
        title: String(it.desc || '').split('\n')[0].trim() || '抖音作品',
        date: ymd(it.create_time),
        url: it.share_url || `https://www.douyin.com/video/${it.aweme_id}`,
      }))
      .filter((it) => it.date)
      .slice(0, 8);
  });
}

async function fetchWechat(latestUrl) {
  return withBrowser(async (context) => {
    const page = await context.newPage();
    await page.goto(latestUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForTimeout(4000);
    const info = await page.evaluate(() => ({
      title:
        (window.msg_title && String(window.msg_title).trim()) ||
        (document.querySelector('meta[property="og:title"]')?.content || '').trim(),
      ct: window.ct || '',
      link: window.msg_link || location.href,
    }));
    if (!info.title) throw new Error('公众号文章没有解析出标题');
    const date = info.ct
      ? new Intl.DateTimeFormat('en-CA', {
          timeZone: 'Asia/Shanghai',
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
        }).format(new Date(Number(info.ct) * 1000))
      : '';
    return [{ title: info.title, date, url: info.link || latestUrl }];
  });
}

function mergeRecent(channels) {
  const labels = { toutiao: '今日头条', weixin: '公众号 · 裘yc的小西瓜', douyin: '抖音' };
  const all = [];
  for (const c of channels) {
    for (const item of c.items || []) {
      all.push({ ...item, source: labels[c.key] || c.name });
    }
  }
  const seen = new Set();
  const perSource = {};
  return all
    .filter((it) => it.title && it.url)
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))
    .filter((it) => {
      if (seen.has(it.url)) return false;
      seen.add(it.url);
      perSource[it.source] = (perSource[it.source] || 0) + 1;
      return perSource[it.source] <= 4;
    })
    .slice(0, 8);
}

async function main() {
  const dry = process.argv.includes('--dry');
  const data = JSON.parse(await fs.readFile(DATA_FILE, 'utf8'));
  const byKey = Object.fromEntries(data.channels.map((c) => [c.key, c]));

  if (byKey.toutiao?.profileUrl) {
    try {
      const items = await fetchToutiao(byKey.toutiao.profileUrl);
      byKey.toutiao.items = items;
      if (items[0]) {
        byKey.toutiao.links = [
          { label: '读最新一篇', url: items[0].url },
          ...(byKey.toutiao.links || []).filter((l) => l.label !== '读最新一篇'),
        ];
      }
      log('头条', items.length, '条，最新：', items[0]?.title || '无');
    } catch (err) {
      log('头条失败，保留旧数据：', err.message);
    }
  }

  if (byKey.douyin?.profileUrl) {
    try {
      const items = await fetchDouyin(byKey.douyin.profileUrl);
      byKey.douyin.items = items;
      if (items[0]) {
        byKey.douyin.links = [
          { label: '读最新一条', url: items[0].url },
          ...(byKey.douyin.links || []).filter((l) => l.label !== '读最新一条'),
        ];
      }
      log('抖音', items.length, '条，最新：', items[0]?.title || '无');
    } catch (err) {
      log('抖音失败，保留旧数据：', err.message);
    }
  } else {
    log('抖音还没填 profileUrl，跳过');
  }

  const wechatLatest = (byKey.weixin?.links || []).find((l) => l.label === '读最新一篇')?.url;
  if (wechatLatest) {
    try {
      const items = await fetchWechat(wechatLatest);
      byKey.weixin.items = items;
      log('公众号', items[0]?.title || '无');
    } catch (err) {
      log('公众号失败，保留旧数据：', err.message);
    }
  }

  data.recent = mergeRecent(data.channels);
  data.updated = ymd(Math.floor(Date.now() / 1000));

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
