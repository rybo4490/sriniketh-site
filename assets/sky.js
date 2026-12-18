(function () {
  var S = window.SKY; if (!S) return;
  document.addEventListener('DOMContentLoaded', function () {
    var cv = document.getElementById('sky'); if (!cv) return;
    var ctx = cv.getContext('2d'), RAD = Math.PI / 180, W = 0, H = 0, dpr = 1;
    let lake=null;
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var header = document.querySelector('.site-header');
    function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    var r = rng(1971), stars = [], i;
    for (i = 0; i < 260; i++) stars.push({ x: r(), y: Math.pow(r(), 1.3), s: r() < .08 ? 1.9 : r() < .3 ? 1.3 : .9, p: r() * 6.28, w: .6 + r() * 1.8, c: r() < .12 ? [255, 214, 170] : r() < .25 ? [190, 210, 255] : [255, 255, 255] });
    var HILLS = [0, 1, 2].map(function (L) { var a = []; for (var k = 0; k < 4; k++) a.push({ f: (.3 + r() * .7) * (1 + k * .9), p: r() * 6.28, m: r() }); return a; });
    var mx = 0, mxT = 0, drag = null, shoot = null, nextShoot = 4, last = 0, onScreen = true, dragged = false, justDragged = false;

    // ---- the weather where the visitor is ----
    var WX = { kind: 'clear', gloom: 0, dark: 0, clouds: 5, wind: 4, dirX: 1, rain: 0, snow: 0, fog: 0, temp: null };
    var drops = [], flakes = [], streaks = [], flash = 0, bolt = null, nextBolt = 2.5;
    for (i = 0; i < 340; i++) drops.push({ x: Math.random(), y: Math.random(), l: 9 + Math.random() * 10, s: 720 + Math.random() * 420 });
    for (i = 0; i < 150; i++) flakes.push({ x: Math.random(), y: Math.random(), r: .9 + Math.random() * 1.6, s: 38 + Math.random() * 55, p: Math.random() * 6.28 });
    for (i = 0; i < 6; i++) streaks.push({ x: Math.random(), y: .15 + Math.random() * .6, l: 60 + Math.random() * 90, p: Math.random() * 6.28 });
    var wxEl = document.createElement('span'); wxEl.className = 'sky-wx'; wxEl.setAttribute('aria-hidden', 'true'); cv.parentNode.appendChild(wxEl);
    var WORDS = { 0: 'clear', 1: 'mostly clear', 2: 'partly cloudy', 3: 'overcast', 45: 'fog', 48: 'fog', 51: 'light drizzle', 53: 'drizzle', 55: 'heavy drizzle', 56: 'freezing drizzle', 57: 'freezing drizzle', 61: 'light rain', 63: 'rain', 65: 'heavy rain', 66: 'freezing rain', 67: 'freezing rain', 71: 'light snow', 73: 'snow', 75: 'heavy snow', 77: 'snow', 80: 'light showers', 81: 'showers', 82: 'heavy showers', 85: 'snow showers', 86: 'heavy snow showers', 95: 'thunderstorm', 96: 'thunderstorm', 99: 'thunderstorm' };
    function setWx(o) {
      var code = o.code, k = code >= 95 ? 'storm' : (code >= 71 && code <= 77) || code === 85 || code === 86 ? 'snow' : (code >= 61 && code <= 67) || (code >= 80 && code <= 82) ? 'rain' : code >= 51 && code <= 57 ? 'drizzle' : code === 45 || code === 48 ? 'fog' : code === 3 ? 'overcast' : code === 2 ? 'partly' : 'clear';
      var cover = typeof o.cover === 'number' ? o.cover / 100 : { clear: .1, partly: .45 }[k] || 1;
      WX.kind = k; WX.gloom = { clear: cover * .12, partly: .1 + cover * .12, overcast: .55, fog: .5, drizzle: .6, rain: .72, storm: .9, snow: .55 }[k];
      WX.dark = { storm: 1, rain: .55, drizzle: .3, overcast: .2 }[k] || 0;
      WX.clouds = k === 'clear' ? Math.round(1 + cover * 5) : k === 'partly' ? 7 + Math.round(cover * 3) : 16;
      WX.rain = k === 'storm' ? 1 : k === 'rain' ? (code === 65 || code === 67 || code === 82 ? 1 : code === 61 || code === 80 ? .5 : .75) : k === 'drizzle' ? .28 : 0;
      WX.snow = k === 'snow' ? (code === 75 || code === 86 ? 1 : code === 73 || code === 85 ? .7 : .42) : 0; WX.fog = k === 'fog' ? 1 : 0;
      WX.wind = typeof o.wind === 'number' ? o.wind : 4; WX.dirX = typeof o.dir === 'number' ? (-Math.sin(o.dir * RAD) >= 0 ? 1 : -1) : 1; WX.temp = o.temp;
      var bits = [WORDS[code] || '']; if (WX.wind >= 18) bits.push('windy');
      if (typeof o.temp === 'number') bits.push(o.cc && o.cc !== 'US' ? Math.round((o.temp - 32) * 5 / 9) + '\u00B0C' : Math.round(o.temp) + '\u00B0F');
      wxEl.textContent = (o.city ? o.city + ': ' : '') + bits.filter(Boolean).join(', ');
      if (window.__skyDraw) window.__skyDraw();
    }
    var FAKE = { clear: [0, 5, 6], cloudy: [3, 100, 7], fog: [45, 100, 3], drizzle: [53, 100, 8], rain: [63, 100, 12], storm: [95, 100, 24], snow: [73, 100, 9], wind: [1, 20, 30] }, picked = '';
    function fake(q) { var F = FAKE[q]; if (!F) return false; picked = q; setWx({ code: F[0], cover: F[1], wind: F[2], dir: 270, temp: q === 'snow' ? 28 : 68, city: '' }); mark(); return true; }
    function mark() { var bs = document.querySelectorAll('.wx-pick button'); for (var n = 0; n < bs.length; n++) bs[n].setAttribute('aria-pressed', bs[n].dataset.wx === picked ? 'true' : 'false'); }
    function picker() {
      if (document.querySelector('.wx-pick')) return; var box = document.createElement('div'); box.className = 'wx-pick'; cv.parentNode.appendChild(box);
      ['clear', 'cloudy', 'fog', 'drizzle', 'rain', 'storm', 'snow', 'wind'].forEach(function (k) { var b = document.createElement('button'); b.type = 'button'; b.dataset.wx = k; b.textContent = k.charAt(0).toUpperCase() + k.slice(1); b.addEventListener('click', function () { fake(k); }); box.appendChild(b); });
      mark();
    }
    function loadWx() {
      var q = ''; try { q = new URLSearchParams(location.search).get('wx') || ''; } catch (e) {}
      if (q) picker();
      if (fake(q)) return;
      try { var c = JSON.parse(sessionStorage.getItem('skyWx') || 'null'); if (c && Date.now() - c.t < 20 * 6e4) { setWx(c); return; } } catch (e) {}
      if (!window.fetch) return;
      fetch('https://get.geojs.io/v1/ip/geo.json').then(function (x) { return x.json(); }).then(function (gj) {
        var la = parseFloat(gj.latitude), lo = parseFloat(gj.longitude); if (isNaN(la) || isNaN(lo)) throw 0;
        return fetch('https://api.open-meteo.com/v1/forecast?latitude=' + la.toFixed(2) + '&longitude=' + lo.toFixed(2) + '&current=weather_code,cloud_cover,wind_speed_10m,wind_direction_10m,temperature_2m&daily=sunrise,sunset&timezone=auto&forecast_days=1&wind_speed_unit=mph&temperature_unit=fahrenheit').then(function (x) { return x.json(); }).then(function (w) {
          var cu = w.current, hr = function (iso) { return +iso.slice(11, 13) + (+iso.slice(14, 16)) / 60; };
          var o = { code: cu.weather_code, cover: cu.cloud_cover, wind: cu.wind_speed_10m, dir: cu.wind_direction_10m, temp: cu.temperature_2m, city: gj.city || '', cc: gj.country_code || '', t: Date.now() };
          try { sessionStorage.setItem('skyWx', JSON.stringify(o)); } catch (e) {}
          if (w.daily && w.daily.sunrise) S.locate(la, hr(w.daily.sunrise[0]), hr(w.daily.sunset[0]));
          setWx(o);
        });
      }).catch(function () {});
    }
    window.__wx = function (kind, wind) { var F = { clear: 0, cloudy: 3, fog: 45, drizzle: 53, rain: 63, storm: 95, snow: 73 }; setWx({ code: F[kind] || 0, cover: kind === 'clear' ? 5 : 100, wind: wind || 6, dir: 270, temp: kind === 'snow' ? 28 : 68, city: '' }); };
    function inArtifact() { return !!(window.claude && typeof window.claude.use === 'function'); }
    if (inArtifact()) picker(); else setTimeout(function () { if (inArtifact()) picker(); }, 1500);

    function size() { if(duck)duck.px=null; if (header) document.documentElement.style.setProperty('--hdr', header.offsetHeight + 'px'); dpr = Math.min(2, window.devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    function geo() { var top = (header ? header.offsetHeight : 58) + 28, hor = H * (lake ? .342 : .49); return { top: top, hor: hor, arc: Math.max(8,hor - top), span: Math.min(.8, .9 - 90 / Math.max(W, 320)) }; }
    function wrap(h) { return ((h + 36) % 24) - 12; }
    function sunAt(t) { var g = geo(), a = S.alt(t), amax = S.alt(S.noon); return { x: (.5 + wrap(t - S.noon) / S.dayLen * g.span) * W, y: g.hor - Math.sin(a * RAD) / Math.sin(amax * RAD) * g.arc, a: a }; }
    function moonAt(t) { var g = geo(), tm = (t + 12) % 24, a = S.alt(tm, true), amax = S.alt(S.noon, true); return { x: (.5 + wrap(tm - S.noon) / (24 - S.dayLen) * g.span) * W, y: g.hor - Math.sin(a * RAD) / Math.sin(amax * RAD) * g.arc * .86, a: a }; }
    function rgb(c, al) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + (al === undefined ? 1 : al) + ')'; }
    function mix(a, b, k) { return a.map(function (v, n) { return Math.round(v + (b[n] - v) * k); }); }
    function clamp(v) { return Math.max(0, Math.min(1, v)); }
    function hillY(L, x, base, amp) { var y = 0, hs = HILLS[L]; for (var k = 0; k < hs.length; k++) y += Math.sin(x / 1100 * 6.28 * hs[k].f + hs[k].p) * (.4 + hs[k].m) / (k * 1.6 + 1); return base + y * amp; }
    function hillPath(L, base, amp, shift) { ctx.beginPath(); ctx.moveTo(0, H); for (var x = 0; x <= W + 8; x += 8) ctx.lineTo(x, hillY(L, x + shift, base, amp)); ctx.lineTo(W, H); ctx.closePath(); }

    function moonPhase() { var syn = 29.530588853, age = ((Date.now() / 864e5 + 2440587.5 - 2451550.1) % syn + syn) % syn; return age / syn; }
    function drawMoon(m, night) {
      var R = Math.max(15, Math.min(22, W / 46)), p = moonPhase(), wan = p > .5, q = Math.max(.085, wan ? 1 - p : p), rx = R * Math.abs(Math.cos(2 * Math.PI * q));
      var g = ctx.createRadialGradient(m.x, m.y, R * .6, m.x, m.y, R * 7); g.addColorStop(0, 'rgba(200,215,255,' + .22 * night + ')'); g.addColorStop(1, 'rgba(200,215,255,0)');
      ctx.fillStyle = g; ctx.fillRect(m.x - R * 7, m.y - R * 7, R * 14, R * 14);
      ctx.save(); ctx.translate(m.x, m.y); if (wan) ctx.scale(-1, 1); ctx.rotate(-.35);
      ctx.fillStyle = 'rgba(150,165,205,' + (.1 + .12 * night) + ')'; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.2832); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, R, -Math.PI / 2, Math.PI / 2, false); ctx.ellipse(0, 0, Math.max(.01, rx), R, 0, Math.PI / 2, -Math.PI / 2, q < .25); ctx.closePath();
      ctx.fillStyle = rgb(mix([226, 232, 240], [250, 246, 232], night), .55 + .45 * night); ctx.fill();
      ctx.save(); ctx.clip();
      if(landscape[3])ctx.drawImage(landscape[3],-R,-R,R*2,R*2);
      ctx.restore(); ctx.restore(); return R;
    }
    function drawSun(s) {
      var low = clamp(1 - s.a / 14), R = Math.max(11, Math.min(18, W / 79)) * (1 + .18 * low), col = mix([255, 248, 222], [255, 122, 58], low * low);
      var gr = R * (7 + 6 * low), g = ctx.createRadialGradient(s.x, s.y, R * .5, s.x, s.y, gr);
      g.addColorStop(0, rgb(mix([255, 244, 200], [255, 150, 70], low), .55)); g.addColorStop(.25, rgb(mix([255, 240, 190], [255, 140, 80], low), .2)); g.addColorStop(1, rgb(col, 0));
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = g; ctx.fillRect(s.x - gr, s.y - gr, gr * 2, gr * 2); ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = rgb(col); ctx.beginPath(); ctx.arc(s.x, s.y, R, 0, 6.2832); ctx.fill(); return R;
    }

    function frame(ts) {
      requestAnimationFrame(frame);
      if ((!onScreen&&!expanded()) || document.hidden) return;
      if (ts - last < (reduce && !pan && !lake?.busy() ? 1000 : lake ? 15 : 35) && !drag) return;
      draw(ts);
    }
    function draw(ts) {
      var dt = Math.max(0, Math.min(.1, (ts - last) / 1000)); last = ts; mx += (mxT - mx) * .08;
      var time = ts / 1000, t = S.hours(), sun = sunAt(t), moon = moonAt(t), c = S.colors(sun.a), g = geo();
      var night = clamp((-sun.a - 1) / 9), dusk = clamp(1 - Math.abs(sun.a - 1) / 9), gloom = WX.gloom, wsp = WX.wind, wdx = WX.dirX;
      const morning=[[32,78,110],[123,167,183],[247,224,185]];
      c=c.map((z,i)=>mix(z,morning[i],.93*(1-night)*(1-dusk)));
      if (gloom > .01) c = c.map(function (col) { var l = (col[0] * .3 + col[1] * .5 + col[2] * .2) * (1 - .45 * WX.dark); return mix(col, [Math.round(l * .95), Math.round(l), Math.round(Math.min(255, l * 1.07))], clamp(gloom * 1.15)); });
      if (!reduce) flash = Math.max(0, flash - dt * 3.4);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var bg = ctx.createLinearGradient(0, 0, 0, g.hor + 10); bg.addColorStop(0, rgb(c[0])); bg.addColorStop(.58, rgb(c[1])); bg.addColorStop(1, rgb(c[2]));
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

      if (night > .02) {
        for (i = 0; i < stars.length; i++) { var st = stars[i], tw = reduce ? .8 : .62 + .38 * Math.sin(time * st.w + st.p), fade = clamp(1.25 - st.y * .9); ctx.fillStyle = rgb(st.c, night * tw * fade * (1 - clamp(gloom * 1.4))); ctx.beginPath(); ctx.arc(st.x * W - mx * 4, st.y * (g.hor - 8), st.s * .75, 0, 6.2832); ctx.fill(); }
        if (!reduce) {
          nextShoot -= dt; if (nextShoot < 0 && !shoot && night > .8) { shoot = { x: (.15 + Math.random() * .6) * W, y: 20 + Math.random() * g.hor * .35, k: 0, d: Math.random() < .5 ? 1 : -1 }; nextShoot = 7 + Math.random() * 9; }
          if (shoot) { shoot.k += dt / .8; var hx = shoot.x + shoot.d * shoot.k * 200, hy = shoot.y + shoot.k * 80, len = 90 * Math.sin(Math.PI * clamp(shoot.k)); var sg = ctx.createLinearGradient(hx, hy, hx - shoot.d * len, hy - len * .4); sg.addColorStop(0, 'rgba(255,255,255,' + .9 * night + ')'); sg.addColorStop(1, 'rgba(255,255,255,0)'); ctx.strokeStyle = sg; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - shoot.d * len, hy - len * .4); ctx.stroke(); if (shoot.k >= 1) shoot = null; }
        }
      }
      var sunR = 0, moonR = 0;
      const skyX=sun.x;
      if(lake){
        const offset=lake.heading()*W*.65;
        sun.x-=offset;moon.x-=offset;
      }
      ctx.globalAlpha = 1 - clamp(gloom * 1.25);
      if (moon.a > -6) moonR = drawMoon(moon, Math.max(night, .25));
      if (sun.a > -6) sunR = drawSun(sun);
      ctx.globalAlpha = 1;

      atmosphere(time,night,dusk,skyX/W);
      if (WX.kind === 'storm' && !reduce) {
        nextBolt -= dt;
        if (nextBolt < 0) { nextBolt = 2.6 + Math.random() * 5; flash = 1; duck.scare = .9; var bx = (.12 + Math.random() * .76) * W, by = g.top - 14, pts = [[bx, by]], end = g.hor - Math.random() * 26; while (by < end) { by += 13 + Math.random() * 15; bx += (Math.random() - .5) * 36; pts.push([bx, by]); } bolt = { pts: pts, t: 0, br: pts.slice(Math.floor(pts.length * .4), Math.floor(pts.length * .4) + 4).map(function (q, n) { return [q[0] + n * 11, q[1] + n * 4]; }) }; }
        if (bolt) { bolt.t += dt; if (bolt.t > .1 && bolt.t < .14) flash = Math.max(flash, .75); var ba = 1 - bolt.t / .34; if (ba <= 0) bolt = null; else { ctx.save(); ctx.shadowColor = 'rgba(170,195,255,.95)'; ctx.shadowBlur = 14; ctx.strokeStyle = 'rgba(248,250,255,' + ba + ')'; ctx.lineJoin = 'round'; ctx.lineWidth = 2.3; ctx.beginPath(); bolt.pts.forEach(function (q, n) { ctx[n ? 'lineTo' : 'moveTo'](q[0], q[1]); }); ctx.stroke(); ctx.lineWidth = 1.2; ctx.beginPath(); bolt.br.forEach(function (q, n) { ctx[n ? 'lineTo' : 'moveTo'](q[0], q[1]); }); ctx.stroke(); ctx.restore(); } }
      } else bolt = null;
      shore(time,dt,night,dusk,sun,moon);
      var floor=H, n2, d;
      if (WX.rain) {
        var nr = Math.round(drops.length * WX.rain * clamp(W / 1000 + .15)), slant = wdx * wsp * 7, sp = WX.kind === 'drizzle' ? .55 : 1;
        ctx.strokeStyle = rgb(mix([214, 226, 244], [150, 170, 210], night), .5); ctx.lineWidth = 1; ctx.beginPath();
        for (n2 = 0; n2 < nr; n2++) { d = drops[n2]; if (!reduce) { d.y += d.s * sp * dt / floor; d.x += slant * dt / W; if (d.y > 1) { d.y -= 1; d.x = Math.random(); } if (d.x > 1.05) d.x -= 1.1; if (d.x < -.05) d.x += 1.1; } var rx0 = d.x * W, ry0 = d.y * floor; ctx.moveTo(rx0, ry0); ctx.lineTo(rx0 - slant * .016, ry0 - d.l * sp); }
        ctx.stroke();
      }
      if (WX.snow) {
        var ns = Math.round(flakes.length * WX.snow * clamp(W / 1000 + .2)); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath();
        for (n2 = 0; n2 < ns; n2++) { d = flakes[n2]; if (!reduce) { d.y += d.s * dt / floor; d.x += (wdx * wsp * 2.4 + Math.sin(time * 1.2 + d.p) * 14) * dt / W; if (d.y > 1) { d.y -= 1; d.x = Math.random(); } if (d.x > 1.05) d.x -= 1.1; if (d.x < -.05) d.x += 1.1; } ctx.moveTo(d.x * W + d.r, d.y * floor); ctx.arc(d.x * W, d.y * floor, d.r, 0, 6.2832); }
        ctx.fill();
      }
      if (wsp >= 18 && !reduce) {
        ctx.strokeStyle = 'rgba(255,255,255,' + (.2 + .1 * (1 - night)) + ')'; ctx.lineWidth = 1.3; ctx.lineCap = 'round';
        for (n2 = 0; n2 < streaks.length; n2++) { d = streaks[n2]; d.x += wdx * wsp * 15 * dt / W; if (d.x > 1.2) { d.x = -.2; d.y = .15 + Math.random() * .6; } if (d.x < -.2) { d.x = 1.2; d.y = .15 + Math.random() * .6; } ctx.beginPath(); for (var q2 = 0; q2 <= 10; q2++) { var sx = d.x * W + wdx * d.l * q2 / 10, sy = d.y * g.hor + Math.sin(q2 * .7 + d.p + time * 2) * 5; ctx[q2 ? 'lineTo' : 'moveTo'](sx, sy); } ctx.stroke(); }
      }
      if (WX.fog) { var fg = mix([226, 230, 234], [70, 78, 96], night); for (n2 = 0; n2 < 3; n2++) { var fy = g.hor - 46 + n2 * 30, fgr = ctx.createLinearGradient(0, fy - 34, 0, fy + 34); fgr.addColorStop(0, rgb(fg, 0)); fgr.addColorStop(.5, rgb(fg, .5)); fgr.addColorStop(1, rgb(fg, 0)); ctx.fillStyle = fgr; ctx.fillRect(0, fy - 34, W, 68); } ctx.fillStyle = rgb(fg, .22); ctx.fillRect(0, 0, W, floor); }
      if (flash > .01) { ctx.fillStyle = 'rgba(236,241,255,' + (flash * .5) + ')'; ctx.fillRect(0, 0, W, floor + 20); }

      cv._sun = sun.a > -3 ? { x: sun.x, y: sun.y, r: sunR } : null; cv._moon = moon.a > -3 ? { x: moon.x, y: moon.y, r: moonR } : null; placeChip();
    }

    // ---- lakeside landmarks: one for each line of research ----
    var THINGS = [
      { k: 'cig', fx: .09, w: 78, h: 74, t: 'Cigarette Advertising Bans', d: 'The 1971 broadcast ban on cigarette ads and deaths from smoking.', href: 'cigarettes.html' },
      { k: 'lotto', fx: .235, w: 68, h: 60, t: 'Gambling Spillovers', d: 'Online sports betting and state lottery sales.', href: 'gambling.html' },
      { k: 'age', fx: .37, w: 50, h: 66, t: 'Unexpected Outcomes of Vice Regulation', d: 'Age-verification laws for pornography sites and rape offenses.', href: 'vice-regulation.html' },
      { k: 'date', fx: .6, w: 36, h: 62, t: 'When AI Becomes a Dating Alternative', d: 'Generative AI and dating app use.', href: 'dating.html' },
      { k: 'store', fx: .735, w: 72, h: 60, t: 'Out of Stock, Out of Mind: Category Purchasing Across Retailers' },
      { k: 'health', fx: .875, w: 36, h: 62, t: 'The Chilling Effect of Dobbs', d: 'Health app use after the Dobbs opinion was leaked.', href: 'dobbs.html' },
      { k: 'duck', fx: .48, w: 34, h: 58, t: 'Ducky' }
    ];
    var duck = THINGS[6], hot = null, ptr = null, tipTimer = null;
    duck.px = null; duck.dir = 1; duck.ph = 0; duck.wait = 1; duck.goal = null; duck.moving = false;
    const band=cv.parentNode, ports=THINGS.filter(o=>o.href);
    const labels=['Cigarette ads','Gambling','Vice regulation','AI & dating','Dobbs'];
    const initialView=window.innerWidth<510?.2:.5;
    let camera=initialView, goal=initialView, berth=null, lakeX=initialView, lakeY=.58, cruise=0, manual=null, pan=null, moved=false, userTime=0;
    const expanded=()=>band.classList.contains('wide-world');
    const span=()=>Math.max(W,expanded()?Math.max(1750,W*1.68):W<510?W*2.5:W<836?W*5/3:W);
    const extent=()=>.5-W/(2*span());
    const limit=v=>Math.max(.5-extent(),Math.min(.5+extent(),v));
    const xpos=f=>W*.5+(f-camera)*span();
    const unit=()=>Math.max(.83,Math.min(H/343,span()/1125,expanded()?2.18:1.4));
    const sea=()=>H*(expanded()?.685:.721);
    let lastPoint=null;
    cv.addEventListener('pointermove',e=>{
      if(lake||e.pointerType!=='mouse'||pan||drag)return;
      const rect=cv.getBoundingClientRect();
      if(e.clientY-rect.top>sea()&&(!lastPoint||Math.abs(lastPoint-e.clientX)>4)){
        lastPoint=e.clientX;navigate(e);
      }
    });
    const bar=document.createElement('nav');bar.className='destinations';bar.setAttribute('aria-label','Research on the lake');band.appendChild(bar);
    const tools=document.createElement('div');tools.className='lake-tools';band.appendChild(tools);
    function tool(text,title,run){
      const b=document.createElement('button');b.type='button';b.textContent=text;b.title=title;b.setAttribute('aria-label',title);
      b.addEventListener('click',run);tools.appendChild(b);return b;
    }
    function voyage(o,center){
      if(lake)return;
      berth=o;manual=null;userTime=performance.now();hot=o;
      if(center)goal=limit(o.fx);
      if(reduce){camera=goal;lakeX=o.fx;draw(performance.now());}
    }
    function sail(d){
      if(lake)return lake.next(d);
      const idx=berth?ports.indexOf(berth):d>0?Math.floor((camera-.1)*5+.0001):Math.ceil((camera-.1)*5-.0001);
      voyage(ports[(idx+d+5)%5],true);
    }
    const prev=tool('‹','Previous project',()=>sail(-1)),next=tool('›','Next project',()=>sail(1));
    const expand=tool('Explore lake','Explore lake',()=>{
      const on=band.classList.toggle('wide-world');
      expand.textContent=lake?(on?'Exit river':'Explore river'):(on?'Exit lake':'Explore lake');expand.setAttribute('aria-expanded',String(on));expand.setAttribute('aria-label',expand.textContent);
      document.documentElement.classList.toggle('lake-open',on);
      for(const el of document.querySelectorAll('body > header,body > main,body > footer'))el.inert=on;
      if(chip){chip.remove();chip=null;}
      if(lake)lake.expand(on);
      size();camera=goal=limit(berth?berth.fx:camera);draw(performance.now());
    });
    expand.setAttribute('aria-expanded','false');
    document.addEventListener('keydown',e=>{
      if(!expanded()&&!band.contains(e.target))return;
      if(e.key==='Escape'&&expanded()){expand.click();expand.focus();}
      if(!lake&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();sail(e.key==='ArrowLeft'?-1:1);}
    });
    ports.forEach((o,j)=>{
      o.fx=.1+.2*j;
      const a=document.createElement('a');a.href=o.href;a.className='lake-port';
      a.setAttribute('aria-label',o.t);a.title=o.t;
      const name=document.createElement('span');name.textContent=labels[j];a.appendChild(name);
      bar.appendChild(a);o.node=a;
      a.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!pan)voyage(o,false);});
      a.addEventListener('focus',()=>{if(a.matches(':focus-visible'))voyage(o,true);});
      a.addEventListener('click',e=>{
        if(moved){e.preventDefault();return;}
        if(window.siteTrack)window.siteTrack('sky_thing',{thing:o.k});
      });
    });
    function layoutPorts(level,scale){
      const heights=[66,46,55,38,46];
      ports.forEach((o,i)=>{
        const x=xpos(o.fx),y=level-heights[i]*scale-45;
        o.bx=x;o.by=level;o.u=scale;o.h=heights[i];o.w=104;
        const a=o.node;
        a.style.transform='translate3d('+Math.round(x-76)+'px,'+Math.round(y)+'px,0)';
        a.style.height=Math.round(level-y+6)+'px';
        a.style.pointerEvents=(x<-4||x>W+4)?'none':'auto';
        a.classList.toggle('arrived',!!berth&&berth===o&&Math.abs(lakeX-o.fx)<.024);
        a.classList.toggle('sailing',berth===o);
      });
    }
    function navigate(e){
      const rect=cv.getBoundingClientRect(),p={x:e.clientX-rect.left,y:e.clientY-rect.top};
      manual=Math.max(.04,Math.min(.96,camera+(p.x-W*.5)/span()));berth=null;userTime=performance.now();
    }
    band.addEventListener('pointerdown',e=>{
      if(lake)return;
      moved=false;
      if(drag||e.target.closest('button,.wx-pick')||e.button!==0)return;
      pan={x:e.clientX,y:e.clientY,c:camera,id:e.pointerId};
    });
    band.addEventListener('pointermove',e=>{
      if(!pan||pan.id!==e.pointerId||drag)return;
      const dx=e.clientX-pan.x,dy=e.clientY-pan.y;
      if(!moved&&(Math.abs(dx)<7||Math.abs(dy)>Math.abs(dx)))return;
      moved=true;
      if(!band.hasPointerCapture(e.pointerId))band.setPointerCapture(e.pointerId);
      if(extent()>.001){camera=goal=limit(pan.c-dx/span());berth=null;manual=camera;}
      else navigate(e);
      userTime=performance.now();
    });
    band.addEventListener('pointerup',e=>{
      if(pan&&!moved&&e.target===cv&&e.clientY-cv.getBoundingClientRect().top>sea()-10)navigate(e);
      pan=null;setTimeout(()=>moved=false,200);
    });
    band.addEventListener('pointercancel',()=>{pan=null;moved=false;});
    const mirror=document.createElement('canvas'),mirrorCtx=mirror.getContext('2d');
    let landscape=[], active=false, wanted='', pending=null, worker, stopped=false;
    function requestTerrain(night,dusk,sx) {
      if (stopped || !W || !H) return;
      const w=Math.min(2688,Math.round(W*Math.max(1.42,dpr))),h=Math.min(960,Math.round(H*Math.max(1.42,dpr)));
      const light=[night,dusk,WX.gloom,WX.snow,sx].map(a=>Math.round(a*10)/10);
      const key=[w,h,...light].join('/');
      if(key===wanted) return;
      wanted=key; pending={w,h,light};
      if(!worker){
        try {worker=new Worker('assets/alpine-worker.js?v=49');}
        catch(e){stopped=true;return;}
        worker.onerror=()=>{stopped=true;worker.terminate();};
        worker.onmessage=({data})=>{
          if(data.failed){stopped=true; worker.terminate();return;}
          landscape.forEach(l=>l.close());landscape=data.layers;
          cv.dataset.renderer='cpp';active=false;
          if(pending) sendTerrain();
          if(!document.hidden)draw(performance.now());
        };
      }
      if(!active)sendTerrain();
    }
    function sendTerrain(){active=true;worker.postMessage(pending);pending=null;}
    function atmosphere(time,night,dusk,sx){
      requestTerrain(night,dusk,sx);
      if(!landscape.length)return;
      const dx=reduce?0:Math.sin(time*.013*WX.dirX)*W*.065-mx*4;
      ctx.drawImage(landscape[0],dx-W*.095,0,W*1.19,H*.94);
    }
    function glow(x,y,r,color){
      const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,'rgba(255,180,90,0)');
      ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
    }
    function shore(time,dt,night,dusk,sun,moon){
      if(lake){
        if(landscape.length){
          const m=landscape[1],offset=lake.shift(),pitch=W*1.74;
          for(let i=0;i<3;i++){
            const left=(i-offset)*pitch;
            if(left<W&&left+pitch>0){
              ctx.save();ctx.translate(i%2?left+pitch:left,0);if(i%2)ctx.scale(-1,1);
              ctx.drawImage(m,0,0,m.width,m.height*.778,0,0,pitch+1,H*.485);
              ctx.restore();
            }
          }
        }
        lake.frame(W,H,time,dt,night,dusk,night>.5?moon.x:sun.x);
        return;
      }
      camera=limit(camera);goal=limit(goal);
      camera+= (goal-camera)*(reduce?1:1-Math.exp(-7*dt));
      const level=sea(),clock=reduce?0:time,u=unit(),rr=rng(1145);
      const shift=(camera-.5)*.29;
      if(landscape.length)ctx.drawImage(landscape[1],0,0,landscape[1].width,landscape[1].height*.778,(-.12-shift)*W,0,1.24*W,level);
      else for(let l=0;l<3;l++){
        ctx.fillStyle=rgb(mix([95-26*l,120-27*l,136-26*l],[6,15,27],night));hillPath(l,H*(.54+.07*l),H*.06,l*3);ctx.fill();
      }
      // Distant birds cross the valley above the far bank.
      if(night<.65&&WX.gloom<.6){
        ctx.save();ctx.globalAlpha=(1-night)*.72;ctx.strokeStyle='#18323b';ctx.lineWidth=Math.max(.85,H*.0022);
        const lead=((clock*.019+.46)%1.24-.12)*W,baseY=H*(.37+.023*Math.sin(clock*.61));
        for(let j=0;j<5;j++){
          const x=lead-j*15,y=baseY+(j%2?-1:1)*j*4;
          const beat=Math.sin(clock*4+j*1.5)*2.5,wing=H*.012;
          ctx.beginPath();ctx.moveTo(x-wing,y+beat);ctx.quadraticCurveTo(x-2,y-2,x,y);ctx.quadraticCurveTo(x+2,y-2,x+wing,y+beat);ctx.stroke();
        }
        ctx.restore();
      }
      const bank=mix([22,39,44],[4,10,16],night);
      ctx.fillStyle=rgb(bank);ctx.fillRect(0,level-2,W,4);
      layoutPorts(level,u);
      // Smaller houses between the stops provide scale along the shoreline.
      for(let j=0;j<160;j++){
        const f=rr(),x=xpos(f),w=(2+rr()*6)*u,h=(1+rr()*4)*u;
        if(x<-20||x>W+20||Math.abs(f*5-Math.round(f*5))>.21)continue;
        ctx.fillStyle=rgb(mix([124,115,92],bank,.36+rr()*.38));ctx.fillRect(x,level-h,w,h);
        ctx.fillStyle=rgb(bank);ctx.beginPath();ctx.moveTo(x-1,level-h);ctx.lineTo(x+w*.5,level-h-w*.4);ctx.lineTo(x+w+1,level-h);ctx.fill();
        ctx.fillStyle=rgb([255,213,148],.22+night*.75);ctx.fillRect(x+w*.4,level-h*.66,u,u);
      }
      ports.forEach((o,j)=>{
        if(o.bx<-160||o.bx>W+160)return;
        if(landscape[4])ctx.drawImage(landscape[4],480*j,0,480,400,o.bx-60*u,level-77.5*u,120*u,100*u);
        if(o===berth||night>.1)glow(o.bx,level-7*u,29*u,'rgba(255,183,95,'+(o===berth?.43:.22*night)+')');
        if(j===0)glow(o.bx+14*u,level-66*u,6*u,'rgba(255,63,34,'+(reduce?.6:.43+.34*Math.sin(clock*3))+')');
      });
      // Reflections sample the actual illuminated shoreline at the current time.
      const line=Math.round(level*dpr), rows=cv.height-line;
      if(mirror.width!==cv.width || mirror.height!==line){mirror.width=cv.width;mirror.height=line;}
      mirrorCtx.drawImage(cv,0,0);
      ctx.save();ctx.setTransform(1,0,0,1,0,0);
      for(let y=0;y<rows;y+=2){
        let f=y/rows, a=(.7+f*3.9)*(1+WX.wind*.015);
        let ofs=a*(Math.sin(y*.39+clock*2.8)+Math.sin(y*7.47-clock*1.7));
        let sy=Math.max(0,Math.min(line-2,line-2-Math.round(y*1.35+ofs*1.74+Math.sin(y*193.21+clock)*4)));
        ctx.drawImage(mirror,0,sy,cv.width,2,ofs-18,line+y,cv.width+36,2);
      }
      ctx.restore();
      let wash=ctx.createLinearGradient(0,level,0,H);
      wash.addColorStop(0,rgb(mix([41,93,102],[7,21,30],night),.32));
      wash.addColorStop(1,rgb(mix([12,63,76],[3,12,23],night),.78));
      ctx.fillStyle=wash;ctx.fillRect(0,level,W,H-level);
      const light=night>.55?moon:sun;
      for(let i=0;i<Math.min(W*1.5,2300);i++){
        const f=rr(),y=level+(H-level)*f,x=W*rr(),pulse=.5+.5*Math.sin(clock*(1+rr()*2)+i);
        const a=clamp(1-Math.abs(x-light.x)/(11+f*W*.09));
        ctx.fillStyle=night>.55?"#abc9df":"#ffebc8";ctx.globalAlpha=pulse*(.16+.75*a*a)*(1-WX.gloom*.7);
        ctx.fillRect(x,y,.55+rr()*f*12,.25+rr()*.59);
      }
      ctx.globalAlpha=1;
      // Quays and the duck share world coordinates, even during a pan.
      if(landscape[4])ports.forEach((o,j)=>{
        ctx.drawImage(landscape[4],480*j,310,480,90,o.bx-60*u,level,120*u,22.5*u);
      });
      if(!reduce&&!pan&&!bar.querySelector('a:hover,a:focus-visible')&&performance.now()-userTime>8500){
        const visible=ports.filter(o=>o.bx>34&&o.bx<W-34);
        if(visible.length){
          cruise=(visible.indexOf(berth)+1)%visible.length;voyage(visible[cruise],false);
        }
      }
      const aim=berth?berth.fx:manual??initialView;
      const dx=(aim-lakeX)*span(),xvel=Math.min(span()*.47,Math.abs(dx)*3.6);
      if(Math.abs(dx)>.3)duck.dir=dx>0?1:-1;
      if(!reduce)lakeX+=Math.sign(dx)*Math.min(Math.abs(dx),xvel*dt)/span();
      lakeX=Math.max(camera-.426*W/span(),Math.min(camera+.426*W/span(),lakeX));
      const depth=berth?.31+.29*clamp(Math.abs(dx)/(span()*.14)):.58;
      lakeY+=(depth-lakeY)*(reduce?1:1-Math.exp(-3*dt));
      duck.bx=xpos(lakeX);duck.by=level+(H-level)*lakeY;duck.w=42;duck.h=28;duck.u=1;
      ctx.save();ctx.translate(duck.bx,duck.by+Math.sin(clock*2)*.72);
      const body=Math.max(1.38,u*1.65)*(.89+lakeY*.24);ctx.scale(duck.dir*body,body);
      ctx.lineWidth=.65;
      for(let k=0;k<9;k++){
        ctx.strokeStyle=rgb([224,235,221],.48-k*.048);
        ctx.beginPath();ctx.ellipse(-k*4,0,9+k*1.9,1.1+k*.34,0,0,Math.PI*2);ctx.stroke();
      }
      function oval(x,y,w,h,angle,c){ctx.fillStyle=rgb(mix(c,[5,12,19],night*.85));ctx.beginPath();ctx.ellipse(x,y,w,h,angle,0,Math.PI*2);ctx.fill();}
      oval(0,0,9,1.5,0,[14,38,48]);oval(0,-4.4,7.4,4.9,0,[56,172,242]);
      for(const s of [-1,1]){
        oval(s*6,-2,1.4,2.4,0,[255,125,25]);oval(s*5,-10,1.2,2.4,0,[15,42,60]);
      }
      oval(0,-10.5,5.4,4.9,0,[61,181,250]);oval(1,-12.4,3.2,1.7,0,[100,211,255]);
      ctx.fillStyle='#173649';ctx.fillRect(-4,-6.8,8,6);
      ctx.fillStyle='#3edbe9';for(let j=0;j<3;j++)ctx.fillRect(-2.6+j*2,-4.7,1.2,1.8);
      ctx.restore();
      if(landscape.length)ctx.drawImage(landscape[2],-W*.032,0,1.064*W,H);
    }

    function clamp2(v, a, b) { return Math.max(a, Math.min(b, v)); }
    var chip = document.createElement('span'); chip.className = 'cue cue-sky'; chip.setAttribute('aria-hidden', 'true'); cv.parentNode.appendChild(chip);
    function placeChip() { if (!chip) return; var o = cv._sun || cv._moon; if (!o) { chip.style.opacity = 0; return; } chip.style.opacity = ''; chip.textContent = cv._sun ? 'Drag the sun' : 'Drag the moon'; chip.style.left = clamp2(o.x, 70, Math.max(70, W - 70)) + 'px'; chip.style.top = (o.y + o.r + 9) + 'px'; if(lake||o.y>H*.39 || W<520)chip.style.opacity='0'; }

    function pos(e) { var b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; }
    function hit(e) { var p = pos(e), best = null, th = null; [['sun', cv._sun], ['moon', cv._moon]].forEach(function (o) { if (!o[1]) return; var dd = Math.hypot(p.x - o[1].x, p.y - o[1].y); if (dd < (th ? o[1].r : Math.max(30, o[1].r * 1.6))) best = o[0]; }); return best; }
    cv.addEventListener('pointermove', function (e) {
      ptr = e.pointerType === 'mouse' ? pos(e) : null;
      if (!drag) { var h0 = hit(e), o = false; cv.style.cursor = h0 ? 'grab' : o ? 'pointer' : '';  return; }
      var g = geo(), fx = (pos(e).x / W + (lake?lake.heading()*.65:0) - .5) / g.span, t = drag === 'sun' ? S.noon + fx * S.dayLen : S.noon + fx * (24 - S.dayLen) - 12;
      S.setOffset(t - S.real()); e.preventDefault();
    });
    cv.addEventListener('pointerleave', function () { ptr = null; });
    cv.addEventListener('pointerdown', function (e) { var h = hit(e); if (!h) return; drag = h; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing'; e.preventDefault(); if (chip) { chip.remove(); chip = null; } });
    function end() { if (!drag) return; justDragged = true; setTimeout(function () { justDragged = false; }, 250); if (!dragged && window.siteTrack) { dragged = true; window.siteTrack('sky_drag', { body: drag }); } drag = null; cv.style.cursor = ''; }
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('touchstart', function (e) { if (drag) e.preventDefault(); }, { passive: false });
    cv.addEventListener('touchmove', function (e) { if (drag) e.preventDefault(); }, { passive: false });
    window.addEventListener('pointermove', function (e) { mxT = (e.clientX / window.innerWidth - .5) * 2; }, { passive: true });
    window.addEventListener('resize', function () { size(); draw(performance.now()); });
    function over() { if (header) header.classList.toggle('over-sky', window.scrollY < cv.clientHeight - header.offsetHeight - 30); }
    window.addEventListener('scroll', over, { passive: true }); over();
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) { onScreen = en[0].isIntersecting; }).observe(cv);
    if(window.ResizeObserver)new ResizeObserver(()=>{if(cv.clientWidth!==W||cv.clientHeight!==H){size();draw(performance.now());}}).observe(cv);
    size(); draw(performance.now()); requestAnimationFrame(frame); window.__skyDraw = function () { draw(performance.now()); }; window.__skyStep = function (n) { for (var q = 0; q < n; q++) draw(Math.max(last, performance.now()) + 33); }; loadWx();
    if(window.createVoyage)window.createVoyage({band,ports,bar,tools,cv,expanded,dragging:()=>!!drag,reduce,
      redraw:()=>draw(performance.now()),fail:()=>{lake=null;draw(performance.now());}
    }).then(v=>{lake=v;pan=null;moved=false;draw(performance.now());}).catch(e=>console.warn('3D lake unavailable',e));
  });
})();
