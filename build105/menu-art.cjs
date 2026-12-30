// 產生 build105/menu.webp（品項螢幕、麵包名牌的字）。改字後重跑：NODE_PATH=<playwright 的 node_modules> node build105/menu-art.cjs
'use strict';
const path = require('path'), fs = require('fs'), { chromium } = require('playwright');
const root = path.join(__dirname, '..'), names = require('./menu.js').NAMES;
const col = (title, note, list, hot) => `<section class="${hot ? 'hot' : ''}"><h2>${title}<small>${note}</small></h2><ul>${list.map(([a, b]) => `<li>${a}${b ? `<b>${b}</b>` : ''}</li>`).join('')}</ul></section>`;
const html = `<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="file:///${root.replace(/\\/g, '/')}/cafe/fonts-cafe.css"><style>
*{margin:0;box-sizing:border-box;font-family:'League Spartan','CD Sans TC'}body{width:2048px;height:512px;background:#fff;position:relative;overflow:hidden}
#m{position:absolute;inset:0 0 auto;height:340px;background:#0c0d0f;color:#fff;display:grid;grid-template-columns:repeat(4,1fr);padding:34px 0 48px}
section{padding:0 44px;border-left:2px solid #2c2f34}section:first-child{border:0}h2{font-size:44px;font-weight:700;display:flex;justify-content:space-between;align-items:baseline;margin-bottom:20px}small{font-size:25px;font-weight:400;color:#aeb4bc}.hot small,.hot b{color:#3CCFD3}
ul{list-style:none;padding:0;columns:1}li{font-size:33px;line-height:49px;font-weight:400;display:flex;justify-content:space-between}li b{font-weight:700}
footer{position:absolute;left:44px;right:44px;top:296px;font-size:23px;color:#aeb4bc}
i{position:absolute;width:256px;height:72px;background:#fff;color:#17181b;font:700 45px/72px 'League Spartan','CD Sans TC';text-align:center;white-space:nowrap}</style>
<div id="m">${col('咖啡', '現煮', [['美式咖啡'], ['拿鐵'], ['卡布奇諾']])}${col('麵包', '15 種', [['可頌、菠蘿、貝果'], ['吐司、長棍、紅豆'], ['肉桂捲、水果丹麥']])}${col('蛋糕', '冷藏', [['莓果鮮奶油'], ['巧克力'], ['香草']])}${col('磅蛋糕', '線上販售', [['原味', 'NT$500'], ['巧克力', 'NT$500'], ['檸檬', 'NT$500']], 1)}<footer>線上虛擬店，餐點是畫面示意。實際販售的只有磅蛋糕。</footer></div>
${names.map((n, i) => `<i style="left:${i % 8 * 256}px;top:${352 + (i >> 3) * 80}px">${n}</i>`).join('')}`;
(async () => {
    const tmp = path.join(root, '_menu.html'); fs.writeFileSync(tmp, html);
    const b = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--allow-file-access-from-files'] }), p = await b.newPage({ viewport: { width: 2048, height: 512 } });
    try {
        await p.goto('file:///' + tmp.replace(/\\/g, '/')); await p.evaluate(() => document.fonts.ready);
        const over = await p.evaluate(() => [...document.querySelectorAll('i,li,h2')].filter(e => e.scrollWidth > e.clientWidth).map(e => e.textContent)); if (over.length) throw Error('字超出 ' + over);
        const png = (await p.screenshot()).toString('base64');
        const url = await p.evaluate(async s => { const m = new Image(); m.src = 'data:image/png;base64,' + s; await m.decode(); const c = document.createElement('canvas'); c.width = 2048; c.height = 512; c.getContext('2d').drawImage(m, 0, 0); return c.toDataURL('image/webp', .9); }, png);
        fs.writeFileSync(path.join(__dirname, 'menu.webp'), Buffer.from(url.split(',')[1], 'base64')); console.log('menu.webp', fs.statSync(path.join(__dirname, 'menu.webp')).size);
    } finally { fs.unlinkSync(tmp); await b.close(); }
})();
