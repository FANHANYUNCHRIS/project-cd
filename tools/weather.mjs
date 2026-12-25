// 把氣象署測站的觀測整理成網頁要的一小份 weather.json（.github/workflows/weather.yml 每 15 分鐘跑一次，放在 weather 分支）。
// 來源：交通部中央氣象署開放資料（官方公開位置，不用金鑰），政府資料開放授權條款第 1 版，可商用、要標明出處（購物說明那張卡有寫）。
// 用法：node tools/weather.mjs <舊的 weather.json> <新的 weather.json>。沒什麼變、而且舊資料還在一小時內，就不寫新檔。
import { readFile, writeFile } from 'node:fs/promises';
const ID = 'C0A9F0', AT = 'https://cwaopendata.s3.ap-northeast-1.amazonaws.com/Observation/', [, , old, out] = process.argv;
const get = async n => { const r = await fetch(AT + n + '.json', { signal: AbortSignal.timeout(60000) }); if (!r.ok) throw new Error(n + ' ' + r.status); const all = (await r.json()).cwaopendata.dataset.Station; return { me: all.find(s => s.StationId === ID), all }; };
const num = v => { const n = parseFloat(v); return Number.isFinite(n) && n === -998 ? 0 : n > -90 ? n : null; };   // -998 是沒下雨，-99、-990 是沒有資料
const [A, B] = await Promise.all([get('O-A0001-001'), get('O-A0002-001').catch(() => null)]), now = A.me, gauge = B?.me; if (!now) throw new Error('找不到測站');
const age = s => Date.now() - Date.parse(s?.ObsTime?.DateTime); if (!(age(now) < 9e6)) throw new Error('觀測太舊，留著上一份');   // 時間讀不出來也算舊
const w = now.WeatherElement || {}, text = typeof w.Weather === 'string' && !w.Weather.startsWith('-') ? w.Weather : '', fresh = age(gauge) < 36e5, t = Date.parse((fresh ? gauge : now).ObsTime.DateTime);
// 雨量筒一格 0.5 公釐，下小雨時一個站常常好幾十分鐘都是 0：附近 4.2 公里內只要有一個站這一小時量到雨、或寫有雨，就算在下雨（擁有者 2026-12-25 發現下雨卻寫陰天）
const spot = s => { const c = s?.GeoInfo?.Coordinates?.find(c => c.CoordinateName === 'WGS84') || s?.GeoInfo?.Coordinates?.[0]; return c ? [+c.StationLatitude, +c.StationLongitude] : null; }, home = spot(now), close = s => { const p = spot(s); return home && p && Math.hypot((p[0] - home[0]) * 111, (p[1] - home[1]) * 100.6) < 4.2 && age(s) < 36e5; };
const near = (B?.all || []).some(s => close(s) && num(s.RainfallElement?.Past1hr?.Precipitation) > 0) || A.all.some(s => close(s) && /雨/.test(s.WeatherElement?.Weather || ''));
const drops = fresh ? num(gauge.RainfallElement?.Past10Min?.Precipitation) : null, wet = drops > 0 || /雨/.test(text) || near;   // 毛毛雨量不到雨量，所以天氣文字寫有雨也算
const rain = wet ? Math.min(1, 0.2 + (drops || 0) / 5) : 0, fog = text.includes('霧') ? 1 : text.includes('靄') ? 0.35 : 0, cloud = rain ? 1 : text.includes('晴') ? 0.1 : text.includes('多雲') ? 0.5 : text.includes('陰') ? 1 : 0.5;
const kind = rain ? (rain > 0.6 ? '大雨' : '小雨') : fog === 1 ? '霧' : cloud < 0.3 ? '晴' : cloud < 0.8 ? '多雲' : '陰';
const next = { t, kind, rain: +rain.toFixed(2), cloud, fog, wind: num(w.WindSpeed) ?? 2, temp: num(w.AirTemperature) };
const last = await readFile(old, 'utf8').then(JSON.parse).catch(() => null), same = last && ['kind', 'rain', 'fog', 'cloud'].every(k => last[k] === next[k]) && Math.round(last.temp) === Math.round(next.temp) && next.t - last.t < 36e5;
if (same || (last && !(next.t >= last.t))) console.log('沒有變'); else { await writeFile(out, JSON.stringify(next) + '\n'); console.log(JSON.stringify(next)); }
