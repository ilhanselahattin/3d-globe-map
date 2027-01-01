// Raised arcs as a WebGL layer that shares the map's depth, plus a light 2D canvas for the moving lights.
// The lights run without redrawing the map, so a resting globe costs almost nothing.
const rad = Math.PI / 180, mix = (a, b, t) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const vec = ([x, y]) => [Math.sin(x * rad) * Math.cos(y * rad), Math.sin(y * rad), Math.cos(x * rad) * Math.cos(y * rad)];
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
export function prepare(r) { r.v = r.c.map(vec); r.lift = r.arc ? r.len / 6371 * .07 : 0; }
// Position at distance d (km) along the route, raised if the route is an arc
export function at(r, d) { let a = 0, b = r.s.length - 1; d = Math.max(0, Math.min(r.len, d)); while (b - a > 1) { const m = (a + b) >> 1; r.s[m] > d ? b = m : a = m; } const q = mix(r.v[a], r.v[b], (d - r.s[a]) / (r.s[b] - r.s[a] || 1)), n = Math.hypot(...q), h = 1 + Math.sin(Math.PI * d / r.len) * r.lift; return q.map(x => x / n * h); }

const vs = 'attribute vec3 a;attribute vec3 b;attribute vec2 s;attribute vec4 c;uniform mat4 m;uniform vec2 v;varying vec4 k;void main(){vec4 p=m*vec4(a,1.);vec4 q=m*vec4(b,1.);vec2 d=normalize((q.xy/q.w-p.xy/p.w)*v+1e-6);p.xy+=vec2(-d.y,d.x)*s.x*s.y/v*p.w;gl_Position=p;k=c;}';
const fs = 'precision mediump float;varying vec4 k;void main(){gl_FragColor=vec4(k.rgb*k.a,k.a);}';
export function layer(map, canvas) {
  let gl, prog, buf, count = 0, M, eye, items = [], lights = [], last = 0, ratio = 1, moving = true, marker = null; const g = canvas.getContext('2d'), glow = new Map();
  const project = p => { const w = M[3] * p[0] + M[7] * p[1] + M[11] * p[2] + M[15]; return [((M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12]) / w + 1) * innerWidth / 2, (1 - (M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13]) / w) * innerHeight / 2]; };
  const visible = p => { const d = [0, 1, 2].map(i => p[i] - eye[i]), a = dot(d, d), b = 2 * dot(eye, d), q = b * b - 4 * a * (dot(eye, eye) - .9995); return q < 0 || (-b - Math.sqrt(q)) / (2 * a) > .985; };
  // The camera position is where x, y and w of the clip matrix are all zero (Cramer's rule)
  const camera = m => { const r = [0, 1, 3].map(i => [m[i], m[4 + i], m[8 + i], -m[12 + i]]), col = i => r.map(x => x[i]), det = (x, y, z) => x[0] * (y[1] * z[2] - y[2] * z[1]) - x[1] * (y[0] * z[2] - y[2] * z[0]) + x[2] * (y[0] * z[1] - y[1] * z[0]), D = det(col(0), col(1), col(2)); return [det(col(3), col(1), col(2)) / D, det(col(0), col(3), col(2)) / D, det(col(0), col(1), col(3)) / D]; };
  const upload = () => {
    if (!gl) return; const out = [];
    for (const { r, color, width, alpha, dash } of items) { const c = hex(color), n = 64, pts = Array.from({ length: n + 1 }, (_, i) => at(r, r.len * i / n));
      for (let i = 0; i < n; i++) { if (dash && i % 4 > 1) continue; const p = pts[i], q = pts[i + 1], x = p.map((t, j) => 2 * q[j] - t), v = (a, b, s) => out.push(...a, ...b, s, width, ...c, alpha); v(p, q, 1); v(p, q, -1); v(q, x, 1); v(q, x, 1); v(p, q, -1); v(q, x, -1); } }
    count = out.length / 12; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.STATIC_DRAW);
  };
  const spot = color => { if (!glow.has(color)) { const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'), y = x.createRadialGradient(24, 24, 0, 24, 24, 24); [[0, '#fff'], [.14, '#fff'], [.24, color + 'cc'], [1, color + '00']].forEach(s => y.addColorStop(...s)); x.fillStyle = y; x.fillRect(0, 0, 48, 48); glow.set(color, c); } return glow.get(color); };
  function draw() {
    const now = performance.now(), dt = Math.min(.05, (now - last) / 1000); last = now; if (!M) return;
    g.setTransform(ratio, 0, 0, ratio, 0, 0); g.clearRect(0, 0, innerWidth, innerHeight); g.lineCap = 'round'; if (canvas.dataset.glow) g.globalCompositeOperation = 'lighter';
    const px = 40030 * Math.cos(map.getCenter().lat * rad) / (512 * 2 ** map.getZoom()), z = Math.max(.6, Math.min(1.2, .4 + map.getZoom() * .12)); // km per pixel
    for (const f of marker ? [] : lights) {
      const r = f.r; if (moving) f.d = (f.d + 36 * f.v * dt * px) % r.len; const p = at(r, f.d); if (!visible(p)) continue;
      let o = project(p); const head = o, fade = Math.min(1, Math.min(f.d, r.len - f.d) / px / 14); g.strokeStyle = f.color;
      for (let i = 1; i < 7; i++) { const d = f.d - i * 6 * z * px; if (d < 0) break; const t = project(at(r, d)); g.globalAlpha = fade * (1 - i / 7) * .8; g.lineWidth = (3.2 - i * .4) * z; g.beginPath(); g.moveTo(...o); g.lineTo(...t); g.stroke(); o = t; }
      g.globalAlpha = fade; g.drawImage(spot(f.color), head[0] - 10 * z, head[1] - 10 * z, 20 * z, 20 * z);
    }
    g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    if (marker) { const q = project(at(marker.r, marker.d)); g.drawImage(spot(marker.color), q[0] - 32, q[1] - 32, 64, 64); g.fillStyle = '#fff'; g.strokeStyle = marker.color; g.lineWidth = 4; g.beginPath(); g.arc(...q, 7, 0, 7); g.fill(); g.stroke(); }
  }
  const size = () => { ratio = Math.min(devicePixelRatio || 1, 2); canvas.width = innerWidth * ratio; canvas.height = innerHeight * ratio; }; size(); addEventListener('resize', size);
  (function loop() { requestAnimationFrame(loop); if (moving && !marker && lights.length && performance.now() - last > 30) draw(); })();
  return {
    project, visible, get ready() { return !!M; },
    set(arcs, lit) { items = arcs; lights = lit; upload(); map.triggerRepaint(); }, mark(m) { marker = m; }, move(v) { moving = v; },
    // Nearest arc to a screen point, for clicks and hover
    hit(p, max = 7) { if (!M) return null; let best = null; for (const { r } of items) { let o = null; for (let i = 0; i <= 48; i++) { const w = at(r, r.len * i / 48), q = visible(w) ? project(w) : null; if (o && q) { const dx = q[0] - o[0], dy = q[1] - o[1], t = Math.max(0, Math.min(1, ((p.x - o[0]) * dx + (p.y - o[1]) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(o[0] + dx * t - p.x, o[1] + dy * t - p.y); if (d < max) { max = d; best = r; } } o = q; } } return best; },
    layer: { id: 'arcs', type: 'custom', renderingMode: '3d',
      onAdd(_, context) { gl = context; prog = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(prog, h); } ['a', 'b', 's', 'c'].forEach((n, i) => gl.bindAttribLocation(prog, i, n)); gl.linkProgram(prog); buf = gl.createBuffer(); upload(); },
      render(_, o) { M = Array.from(o.defaultProjectionData.mainMatrix); eye = camera(M);
        if (count) { gl.bindVertexArray?.(null); gl.useProgram(prog); gl.uniformMatrix4fv(gl.getUniformLocation(prog, 'm'), false, new Float32Array(M)); gl.uniform2f(gl.getUniformLocation(prog, 'v'), innerWidth / 2, innerHeight / 2); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(false); gl.disable(gl.CULL_FACE); gl.disable(gl.STENCIL_TEST); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          [[0, 3, 0], [1, 3, 12], [2, 2, 24], [3, 4, 32]].forEach(([i, n, off]) => { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor?.(i, 0); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, off); }); gl.drawArrays(gl.TRIANGLES, 0, count); gl.depthMask(true); }
        draw(); } }
  };
}
