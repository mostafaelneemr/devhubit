/*
 * DevHubIT - New Year mode (2027)
 * - Festive strip at the very top of the page with an on/off switch.
 * - Falling gold confetti + occasional fireworks on a canvas that never blocks clicks.
 * - The visitor's choice is remembered in localStorage.
 * - Turns itself off automatically after NY_END, and starts off for visitors
 *   who ask their system for reduced motion.
 * To remove the feature completely: delete this file and its <script> tag.
 */
(function () {
    'use strict';

    var NY_END = new Date('2027-01-15T00:00:00+02:00');
    var NEW_YEAR = 2027;
    var STORE_KEY = 'devhubit-newyear-mode';

    if (new Date() > NY_END) return;

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function readPref() {
        try {
            var v = localStorage.getItem(STORE_KEY);
            if (v === 'on') return true;
            if (v === 'off') return false;
        } catch (e) { /* storage blocked */ }
        return !reduceMotion;
    }

    function savePref(on) {
        try { localStorage.setItem(STORE_KEY, on ? 'on' : 'off'); } catch (e) { /* ignore */ }
    }

    function isArabic() {
        return (document.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('ar') === 0;
    }

    var TEXT = {
        en: {
            greet: 'Happy New Year ' + NEW_YEAR + '! Wishing you a year of smooth systems and big wins.',
            off: 'Turn off New Year mode',
            on: 'New Year mode',
            cta: 'Start your project'
        },
        ar: {
            greet: 'كل سنة وانت طيب! سنة ' + NEW_YEAR + ' سعيدة، وسنة شغلك فيها ماشي بسيستم.',
            off: 'إيقاف وضع رأس السنة',
            on: 'وضع رأس السنة',
            cta: 'ابدأ مشروعك'
        }
    };

    /* ---------- styles ---------- */
    var css = '' +
        '#ny-strip{position:relative;z-index:60;overflow:hidden;color:#fff;font-family:inherit;' +
        'background:linear-gradient(90deg,#0c4a6e,#1e1b4b 45%,#0c4a6e);border-bottom:1px solid rgba(251,191,36,.35)}' +
        '#ny-strip .ny-inner{max-width:80rem;margin:0 auto;padding:8px 16px;display:flex;align-items:center;' +
        'justify-content:center;gap:12px;flex-wrap:wrap;font-size:13px;font-weight:700;text-align:center}' +
        '#ny-strip .ny-year{display:inline-block;padding:1px 10px;border-radius:999px;color:#1e1b4b;' +
        'background:linear-gradient(90deg,#fde68a,#f59e0b,#fde68a);background-size:200% 100%;' +
        'animation:ny-shine 3s linear infinite;font-weight:900;letter-spacing:.5px}' +
        '#ny-strip .ny-shimmer{position:absolute;inset:0;pointer-events:none;' +
        'background:linear-gradient(110deg,transparent 30%,rgba(255,255,255,.12) 50%,transparent 70%);' +
        'background-size:250% 100%;animation:ny-sweep 4.5s ease-in-out infinite}' +
        '#ny-strip a.ny-cta{color:#fde68a;text-decoration:underline;text-underline-offset:3px}' +
        '#ny-strip button,#ny-reopen{font-family:inherit;cursor:pointer;border-radius:999px;font-weight:800;' +
        'font-size:12px;transition:background .2s,transform .2s}' +
        '#ny-strip button{border:1px solid rgba(255,255,255,.35);background:rgba(255,255,255,.1);color:#fff;padding:4px 12px}' +
        '#ny-strip button:hover{background:rgba(255,255,255,.22)}' +
        '#ny-reopen{position:fixed;bottom:18px;z-index:70;border:1px solid #f59e0b;background:#fff;color:#92400e;' +
        'padding:7px 12px;box-shadow:0 6px 20px rgba(0,0,0,.12)}' +
        '#ny-reopen:hover{transform:translateY(-2px)}' +
        '#ny-canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40}' +
        '@keyframes ny-shine{to{background-position:-200% 0}}' +
        '@keyframes ny-sweep{0%{background-position:150% 0}60%,100%{background-position:-100% 0}}' +
        '@media (prefers-reduced-motion:reduce){#ny-strip .ny-year,#ny-strip .ny-shimmer{animation:none}}';
    var style = document.createElement('style');
    style.id = 'ny-style';
    style.textContent = css;
    document.head.appendChild(style);

    /* ---------- strip + buttons ---------- */
    var strip, reopen, canvas, anim;

    function render() {
        var t = isArabic() ? TEXT.ar : TEXT.en;
        if (strip) {
            strip.querySelector('.ny-msg').textContent = t.greet;
            strip.querySelector('.ny-cta').textContent = t.cta;
            var b = strip.querySelector('button');
            b.textContent = t.off;
            b.setAttribute('aria-label', t.off);
        }
        if (reopen) {
            reopen.textContent = '🎆 ' + t.on;
            reopen.style.left = isArabic() ? 'auto' : '18px';
            reopen.style.right = isArabic() ? '18px' : 'auto';
        }
    }

    function buildStrip() {
        strip = document.createElement('div');
        strip.id = 'ny-strip';
        strip.setAttribute('role', 'region');
        strip.setAttribute('aria-label', 'New Year ' + NEW_YEAR);
        strip.innerHTML =
            '<div class="ny-shimmer"></div>' +
            '<div class="ny-inner">' +
            '<span aria-hidden="true">🎆</span>' +
            '<span class="ny-year">' + NEW_YEAR + '</span>' +
            '<span class="ny-msg"></span>' +
            '<a class="ny-cta" target="_blank" rel="noopener" href="https://wa.me/201555646040"></a>' +
            '<button type="button"></button>' +
            '</div>';
        strip.querySelector('button').addEventListener('click', function () { setMode(false); });
        document.body.insertBefore(strip, document.body.firstChild);
    }

    function buildReopen() {
        reopen = document.createElement('button');
        reopen.id = 'ny-reopen';
        reopen.type = 'button';
        reopen.addEventListener('click', function () { setMode(true); });
        document.body.appendChild(reopen);
    }

    /* ---------- canvas: confetti + fireworks ---------- */
    function startCanvas() {
        if (reduceMotion) return; // greeting strip only, no moving particles
        canvas = document.createElement('canvas');
        canvas.id = 'ny-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.appendChild(canvas);
        var ctx = canvas.getContext('2d');
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var W, H;
        var COLORS = ['#fbbf24', '#f59e0b', '#fde68a', '#38bdf8', '#34d399', '#ffffff'];

        function resize() {
            W = window.innerWidth; H = window.innerHeight;
            canvas.width = W * dpr; canvas.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        resize();
        window.addEventListener('resize', resize);

        var confetti = [];
        var count = W < 640 ? 28 : 55;
        function newPiece(top) {
            return {
                x: Math.random() * W,
                y: top ? -10 - Math.random() * H * 0.3 : Math.random() * H,
                w: 4 + Math.random() * 5, h: 6 + Math.random() * 8,
                vy: 0.4 + Math.random() * 0.9, vx: -0.3 + Math.random() * 0.6,
                rot: Math.random() * Math.PI, vr: -0.04 + Math.random() * 0.08,
                sway: Math.random() * Math.PI * 2,
                c: COLORS[(Math.random() * COLORS.length) | 0],
                a: 0.35 + Math.random() * 0.4
            };
        }
        for (var i = 0; i < count; i++) confetti.push(newPiece(false));

        var sparks = [];
        var nextBurst = 1200;
        function burst() {
            var cx = W * (0.15 + Math.random() * 0.7);
            var cy = H * (0.15 + Math.random() * 0.3);
            var c = COLORS[(Math.random() * 4) | 0];
            var n = W < 640 ? 26 : 42;
            for (var k = 0; k < n; k++) {
                var ang = (Math.PI * 2 * k) / n;
                var sp = 1.2 + Math.random() * 2.2;
                sparks.push({ x: cx, y: cy, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, life: 1, c: c });
            }
        }

        var last = performance.now();
        function frame(now) {
            var dt = Math.min(now - last, 50); last = now;
            var f = dt / 16.7;
            ctx.clearRect(0, 0, W, H);

            for (var j = 0; j < confetti.length; j++) {
                var p = confetti[j];
                p.sway += 0.02 * f;
                p.x += (p.vx + Math.sin(p.sway) * 0.4) * f;
                p.y += p.vy * f;
                p.rot += p.vr * f;
                if (p.y > H + 20) confetti[j] = newPiece(true);
                ctx.save();
                ctx.globalAlpha = p.a;
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rot);
                ctx.fillStyle = p.c;
                ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.rot)));
                ctx.restore();
            }

            nextBurst -= dt;
            if (nextBurst <= 0 && !document.hidden) { burst(); nextBurst = 3500 + Math.random() * 3500; }
            for (var s = sparks.length - 1; s >= 0; s--) {
                var q = sparks[s];
                q.x += q.vx * f; q.y += q.vy * f;
                q.vy += 0.035 * f; q.vx *= 0.985; q.vy *= 0.985;
                q.life -= 0.013 * f;
                if (q.life <= 0) { sparks.splice(s, 1); continue; }
                ctx.globalAlpha = q.life * 0.9;
                ctx.fillStyle = q.c;
                ctx.beginPath();
                ctx.arc(q.x, q.y, 1.8, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
            anim = requestAnimationFrame(frame);
        }
        anim = requestAnimationFrame(frame);
        canvas._cleanup = function () { window.removeEventListener('resize', resize); };
    }

    function stopCanvas() {
        if (anim) cancelAnimationFrame(anim);
        anim = null;
        if (canvas) {
            canvas._cleanup && canvas._cleanup();
            canvas.remove();
            canvas = null;
        }
    }

    /* ---------- mode switch ---------- */
    function setMode(on) {
        savePref(on);
        if (on) {
            if (!strip) buildStrip();
            strip.style.display = '';
            if (reopen) reopen.style.display = 'none';
            if (!canvas) startCanvas();
        } else {
            if (strip) strip.style.display = 'none';
            if (!reopen) buildReopen();
            reopen.style.display = '';
            stopCanvas();
        }
        render();
    }

    function init() {
        setMode(readPref());
        // Follow the site's language switch (Alpine updates <html lang>).
        new MutationObserver(render).observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] });
    }

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
})();
