// 重算園區地面圖：node build105/ground-bake.cjs（要有 playwright 的瀏覽器）
const fs = require('fs'), path = require('path');
module.exports = async (page, check = false) => {
    const src = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
    await page.setContent('<body></body>');
    for (const f of ['three.local.js', 'kit.js', 'ground-bake.js', 'park.js']) await page.addScriptTag({content:src(f)});
    const data = await page.evaluate(() => { const all = Park105(THREE, Kit105(THREE)); return GroundBake105(all); });
    const target = path.join(__dirname, 'ground-data.js');
    if (check) {
        const saved = {};
        require('vm').runInNewContext(fs.readFileSync(target, 'utf8'), {window:saved});
        const old = saved.GroundData105;
        for (const key of ['w','h','x','z','step','cell']) {
            if (old[key] !== data[key]) throw new Error(key + ' ' + old[key] + ' → ' + data[key]);
        }
        const a = old.cells, b = data.cells;
        let changed = 0, first, max = 0;
        for (let i = 0; i < Math.max(a.length, b.length); i += 3) {
            const prev = a.slice(i,i+3), next = b.slice(i,i+3);
            if (prev.join() === next.join()) continue;
            if (!changed++) first = '#' + (i/3) + ' [' + prev + '] → [' + next + ']';
            for (let j = 0; j < Math.min(prev.length,next.length); j++)
                max = Math.max(max, Math.abs(prev[j]-next[j]));
        }
        if (changed) throw new Error('地面區段 ' + a.length/3 + ' → ' + b.length/3 +
            '，相異 ' + changed + '，最大座標差 ' + max + '，首筆 ' + first);
        if (old.png !== data.png) {
            const diff = await page.evaluate(async urls => {
                const images = await Promise.all(urls.map(async url => {
                    const img = new Image();
                    img.src = url;
                    await img.decode();
                    const canvas = document.createElement('canvas');
                    canvas.width = img.width;
                    canvas.height = img.height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img,0,0);
                    return ctx.getImageData(0,0,img.width,img.height);
                }));
                const [a,b] = images;
                if (a.width !== b.width || a.height !== b.height) return '圖檔尺寸不同';
                let n = 0, first;
                for (let i=0; i<a.data.length; i+=4) {
                    if (a.data[i] === b.data[i] && a.data[i+1] === b.data[i+1]) continue;
                    if (!n++) first = [i/4 % a.width, Math.floor(i/4/a.width)];
                }
                return n ? '距離圖差異 ' + n + ' 像素，首筆 ' + first : '';
            }, [old.png,data.png]);
            if (diff) throw new Error(diff);
        }
        console.log('地面圖重算一致');
        return;
    }
    fs.writeFileSync(target, '/* ground-bake.cjs 算出來的，不要手改 */\nwindow.GroundData105 = ' + JSON.stringify(data) + ';\n');
    console.log('格子', data.cells.length/3, '檔案', fs.statSync(path.join(__dirname, 'ground-data.js')).size);
};

if (require.main === module) {
    (async () => {
        const args = process.argv.slice(2);
        if (args.length && (args.length !== 1 || args[0] !== '--check'))
            throw new Error('node build105/ground-bake.cjs [--check]');
        const chromium = require('playwright').chromium;
        const browser = await chromium.launch(fs.existsSync(chromium.executablePath()) ? {} : {channel:'chrome'});
        try {
            await module.exports(await browser.newPage(), args.includes('--check'));
        } finally {
            await browser.close();
        }
    })().catch(err => { console.error(err); process.exitCode = 1; });
}
