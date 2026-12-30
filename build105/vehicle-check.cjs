const fs = require('fs');
const park = fs.readFileSync('build105/park.js', 'utf8');
const life = fs.readFileSync('build105/life.js', 'utf8');
const assert = (ok, message) => { if (!ok) throw new Error(message); };
const get = (text, regex, label) => { const m = text.match(regex); assert(m, `missing ${label}`); return +m[1]; };
const glassWidth = get(park, /const width = glass \? ([\d.]+) : 1\.84;/, 'static glass width');
const bodyWidth = get(park, /const width = glass \? [\d.]+ : ([\d.]+);/, 'body width');
const glassTop = get(park, /s\.lineTo\(0\.58, ([\d.]+)\)/, 'static glass top');
const sill = get(park, /s\.lineTo\(1\.55, ([\d.]+)\)/, 'body sill');
assert(glassWidth === 1.62 && bodyWidth === 1.84, `car widths: glass ${glassWidth}, body ${bodyWidth}`);
assert(glassTop > sill, `glass does not rise beyond body upper edge: ${glassTop} <= ${sill}`);
assert(life.includes('carSide(1.62, true)') && life.includes('s.lineTo(1.55, .79)'), 'life car profile differs from park profile');
const lampParkZ = get(park, /at\(x, y, z, yaw\)\.box\('red', 0, 0\.59, (-[\d.]+)/, 'static tail light');
const lampLifeZ = get(life, /c\.box\('red', 0, \.59, (-[\d.]+), 1\.22, \.045, ([\d.]+)\)/, 'life tail light');
const lampDepth = get(life, /c\.box\('red', 0, \.59, -[\d.]+, 1\.22, \.045, ([\d.]+)\)/, 'tail light thickness');
assert(Math.abs(lampParkZ-lampLifeZ)<1e-9 && Math.abs(Math.abs(lampLifeZ)+lampDepth/2-2.22)<1e-6, 'tail light is not flush with rear body');
const seatCenter = get(park, /c\.box\('white', 0, ([\d.]+), -0\.30, 0\.34, 0\.10, 0\.76\)/, 'saddle center');
const seatBottom = seatCenter - .05;
// Rear shell edge is quadratic from (.24,.42), through control (.42,.43), to (.55,.52).
let lo = 0, hi = 1; for (let i = 0; i < 40; i++) { const t = (lo + hi) / 2, x = .24*(1-t)*(1-t) + .42*2*(1-t)*t + .55*t*t; if (x < .30) lo = t; else hi = t; }
const t = (lo + hi) / 2, shellTop = .42*(1-t)*(1-t) + .43*2*(1-t)*t + .52*t*t;
const saddleGap = seatBottom - shellTop;
assert(saddleGap >= 0 && saddleGap < .01, `saddle gap ${(saddleGap*100).toFixed(2)} cm`);
const cornerRadius = get(park, /const r = ([\d.]+), cz = z \+ side \* r/, 'road corner radius');
assert(cornerRadius >= 3, `corner radius ${cornerRadius}m`);
console.log(`PASS: glass width ${glassWidth.toFixed(2)}m, body width ${bodyWidth.toFixed(2)}m, glass rises ${(glassTop-sill).toFixed(2)}m above body; saddle gap ${(saddleGap*100).toFixed(2)}cm; corner radius ${cornerRadius.toFixed(1)}m.`);
