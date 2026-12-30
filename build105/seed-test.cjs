const { spawn } = require('child_process');
const path = require('path');

const [mode, fromText, toText] = process.argv.slice(2);
if (!['normal', 'close'].includes(mode)) throw new Error('用法：node seed-test.cjs normal|close 起始種子 結束種子');
const from = Number(fromText), to = Number(toText);
if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to < from || to > 0xffffffff) throw new Error('種子範圍必須是正整數，且起始值不可大於結束值');
const seeds = Array.from({ length: to - from + 1 }, (_, i) => from + i);
const workers = Math.min(4, seeds.length);
let next = 0, failed = 0;

async function runWorker() {
    while (next < seeds.length) {
        const seed = seeds[next++];
        const child = spawn(process.execPath, [path.join(__dirname, 'walk-test.cjs')], {
            env: { ...process.env, CREW_SEED: String(seed), WALK_MODE: mode, WALK_HZ: '20' },
            stdio: ['ignore', 'pipe', 'pipe']
        });
        let output = '';
        child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8');
        child.stdout.on('data', chunk => output += chunk);
        child.stderr.on('data', chunk => output += chunk);
        const code = await new Promise(resolve => child.on('close', resolve));
        if (code === 0) console.log(`${mode} seed ${seed}: PASS`);
        else { failed++; console.error(`${mode} seed ${seed}: FAIL\n${output.trim()}`); }
    }
}

Promise.all(Array.from({ length: workers }, runWorker)).then(() => {
    console.log(`${mode}: ${seeds.length - failed}/${seeds.length} passed (${workers} workers)`);
    if (failed) process.exitCode = 1;
});
