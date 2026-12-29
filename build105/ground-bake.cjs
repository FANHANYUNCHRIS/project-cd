// 重算園區地面圖：node build105/ground-bake.cjs（要有 playwright 的瀏覽器）
const fs = require('fs'), path = require('path');
module.exports = async page => {
    const src = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
    await page.setContent('<body></body>');
    for (const f of ['three.local.js', 'kit.js', 'ground-bake.js', 'park.js']) await page.addScriptTag({content:src(f)});
    const data = await page.evaluate(() => { const all = Park105(THREE, Kit105(THREE)); return GroundBake105(all); });
    fs.writeFileSync(path.join(__dirname, 'ground-data.js'), '/* ground-bake.cjs 算出來的，不要手改 */\nwindow.GroundData105 = ' + JSON.stringify(data) + ';\n');
    console.log('格子', data.cells.length/3, '檔案', fs.statSync(path.join(__dirname, 'ground-data.js')).size);
};
