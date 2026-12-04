/*
 * DevHubIT - Christmas & New Year mode (2027)
 * - Red/green greeting strip at the very top with an on/off switch,
 *   plus a row of twinkling Christmas lights under it.
 * - A Santa hat on the header logo.
 * - Gentle snowfall on a canvas that never blocks clicks.
 * - The visitor's choice is remembered in localStorage.
 * - Turns itself off automatically after NY_END (covers 7 January too),
 *   and starts without falling snow for visitors who ask for reduced motion.
 * To remove the feature completely: delete this file and its <script> tags.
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
        return true;
    }

    function savePref(on) {
        try { localStorage.setItem(STORE_KEY, on ? 'on' : 'off'); } catch (e) { /* ignore */ }
    }

    function isArabic() {
        return (document.documentElement.getAttribute('lang') || '').toLowerCase().indexOf('ar') === 0;
    }

    var TEXT = {
        en: {
            greet: 'Merry Christmas & Happy New Year ' + NEW_YEAR + '! May your systems run smoothly all year.',
            off: 'Turn off holiday mode',
            on: 'Holiday mode',
            cta: 'Start your project'
        },
        ar: {
            greet: 'كريسماس سعيد وكل سنة وانت طيب! سنة ' + NEW_YEAR + ' سعيدة وشغلك فيها ماشي بسيستم.',
            off: 'إيقاف وضع الكريسماس',
            on: 'وضع الكريسماس',
            cta: 'ابدأ مشروعك'
        }
    };

    /* ---------- styles ---------- */
    var BULBS = ['#ef4444', '#fbbf24', '#22c55e', '#38bdf8', '#f472b6'];
    var css = '' +
        '#ny-strip{position:relative;z-index:60;overflow:hidden;color:#fff;font-family:inherit;' +
        'background:linear-gradient(90deg,#7f1d1d,#b91c1c 30%,#991b1b 50%,#b91c1c 70%,#7f1d1d)}' +
        '#ny-strip::before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.18;' +
        'background-image:radial-gradient(#fff 1.2px,transparent 1.6px),radial-gradient(#fff 1px,transparent 1.4px);' +
        'background-size:46px 46px,29px 29px;background-position:0 0,14px 9px}' +
        '#ny-strip .ny-inner{position:relative;max-width:80rem;margin:0 auto;padding:9px 16px 12px;display:flex;' +
        'align-items:center;justify-content:center;gap:12px;flex-wrap:wrap;font-size:13px;font-weight:700;text-align:center}' +
        '#ny-strip .ny-tree{font-size:18px;line-height:1}' +
        '#ny-strip .ny-year{display:inline-block;padding:1px 10px;border-radius:999px;color:#14532d;' +
        'background:linear-gradient(90deg,#fef3c7,#fbbf24,#fef3c7);background-size:200% 100%;' +
        'animation:ny-shine 3s linear infinite;font-weight:900;letter-spacing:.5px}' +
        '#ny-strip a.ny-cta{color:#fde68a;text-decoration:underline;text-underline-offset:3px}' +
        '#ny-strip button,#ny-reopen{font-family:inherit;cursor:pointer;border-radius:999px;font-weight:800;' +
        'font-size:12px;transition:background .2s,transform .2s}' +
        '#ny-strip button{border:1px solid rgba(255,255,255,.45);background:rgba(255,255,255,.12);color:#fff;padding:4px 12px}' +
        '#ny-strip button:hover{background:rgba(255,255,255,.25)}' +
        /* string of lights along the bottom edge of the strip */
        '#ny-lights{position:absolute;left:0;right:0;bottom:-2px;height:14px;display:flex;justify-content:space-around;' +
        'pointer-events:none;background:linear-gradient(#14532d,#14532d) center 2px/100% 2px no-repeat}' +
        '#ny-lights i{display:block;width:7px;height:10px;margin-top:3px;border-radius:50% 50% 45% 45%;' +
        'animation:ny-twinkle 1.6s ease-in-out infinite}' +
        '#ny-reopen{position:fixed;bottom:18px;z-index:70;border:1px solid #b91c1c;background:#fff;color:#991b1b;' +
        'padding:7px 12px;box-shadow:0 6px 20px rgba(0,0,0,.12)}' +
        '#ny-reopen:hover{transform:translateY(-2px)}' +
        /* Santa hat on the logo */
        '.ny-hat-host{position:relative;overflow:visible!important}' +
        '.ny-hat{position:absolute;top:-15px;left:50%;width:30px;height:24px;transform:translateX(-30%) rotate(-14deg);' +
        'pointer-events:none;z-index:2;filter:drop-shadow(0 1px 1px rgba(0,0,0,.2))}' +
        '#ny-canvas{position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:40}' +
        '@keyframes ny-shine{to{background-position:-200% 0}}' +
        '@keyframes ny-twinkle{0%,100%{opacity:1;filter:brightness(1.25)}50%{opacity:.35;filter:brightness(.8)}}' +
        '@media (prefers-reduced-motion:reduce){#ny-strip .ny-year,#ny-lights i{animation:none}}';
    var style = document.createElement('style');
    style.id = 'ny-style';
    style.textContent = css;
    document.head.appendChild(style);

    var HAT_SVG =
        '<svg class="ny-hat" viewBox="0 0 30 24" aria-hidden="true">' +
        '<path d="M4 18 C6 8 13 2 21 3 C25 4 27 8 27 12 L24 11 C22 8 18 9 17 12 L26 18 Z" fill="#dc2626"/>' +
        '<path d="M8 10 C11 6 15 4 19 4" stroke="#ef4444" stroke-width="2" fill="none" stroke-linecap="round"/>' +
        '<rect x="2" y="16.5" width="26" height="5.5" rx="2.75" fill="#fff"/>' +
        '<circle cx="26.5" cy="12" r="3.2" fill="#fff"/>' +
        '</svg>';

    /* ---------- strip, lights, hat, buttons ---------- */
    var strip, reopen, canvas, anim, hats = [];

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
            reopen.textContent = '🎄 ' + t.on;
            reopen.style.left = isArabic() ? 'auto' : '18px';
            reopen.style.right = isArabic() ? '18px' : 'auto';
        }
    }

    function buildStrip() {
        strip = document.createElement('div');
        strip.id = 'ny-strip';
        strip.setAttribute('role', 'region');
        strip.setAttribute('aria-label', 'Christmas and New Year ' + NEW_YEAR);
        var bulbs = '';
        var n = Math.max(14, Math.round(window.innerWidth / 38));
        for (var i = 0; i < n; i++) {
            bulbs += '<i style="background:' + BULBS[i % BULBS.length] +
                ';box-shadow:0 0 8px ' + BULBS[i % BULBS.length] +
                ';animation-delay:' + ((i % 5) * 0.32).toFixed(2) + 's"></i>';
        }
        strip.innerHTML =
            '<div class="ny-inner">' +
            '<span class="ny-tree" aria-hidden="true">🎄</span>' +
            '<span class="ny-year">' + NEW_YEAR + '</span>' +
            '<span class="ny-msg"></span>' +
            '<a class="ny-cta" target="_blank" rel="noopener" href="https://wa.me/201555646040"></a>' +
            '<button type="button"></button>' +
            '</div>' +
            '<div id="ny-lights" aria-hidden="true">' + bulbs + '</div>';
        strip.querySelector('button').addEventListener('click', function () { setMode(false); });
        document.body.insertBefore(strip, document.body.firstChild);
    }

    function addHats() {
        var icons = document.querySelectorAll('header .fa-circle-nodes');
        for (var i = 0; i < icons.length; i++) {
            var host = icons[i].parentElement;
            if (!host || host.querySelector('.ny-hat')) continue;
            host.classList.add('ny-hat-host');
            host.insertAdjacentHTML('beforeend', HAT_SVG);
            hats.push(host);
        }
    }

    function removeHats() {
        for (var i = 0; i < hats.length; i++) {
            var h = hats[i].querySelector('.ny-hat');
            if (h) h.remove();
            hats[i].classList.remove('ny-hat-host');
        }
        hats = [];
    }

    function buildReopen() {
        reopen = document.createElement('button');
        reopen.id = 'ny-reopen';
        reopen.type = 'button';
        reopen.addEventListener('click', function () { setMode(true); });
        document.body.appendChild(reopen);
    }

    /* ---------- canvas: snowfall ---------- */
    function startCanvas() {
        if (reduceMotion) return; // strip, lights and hat only; no falling snow
        canvas = document.createElement('canvas');
        canvas.id = 'ny-canvas';
        canvas.setAttribute('aria-hidden', 'true');
        document.body.appendChild(canvas);
        var ctx = canvas.getContext('2d');
        var dpr = Math.min(window.devicePixelRatio || 1, 2);
        var W, H;

        function resize() {
            W = window.innerWidth; H = window.innerHeight;
            canvas.width = W * dpr; canvas.height = H * dpr;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        resize();
        window.addEventListener('resize', resize);

        var flakes = [];
        var count = W < 640 ? 45 : 90;
        function newFlake(top) {
            var r = 1 + Math.random() * 3.2;
            return {
                x: Math.random() * W,
                y: top ? -10 : Math.random() * H,
                r: r,
                vy: 0.35 + r * 0.25 + Math.random() * 0.3,
                sway: Math.random() * Math.PI * 2,
                swaySpeed: 0.008 + Math.random() * 0.02,
                a: 0.55 + Math.random() * 0.4,
                star: r > 3.4 - Math.random() * 0.6
            };
        }
        for (var i = 0; i < count; i++) flakes.push(newFlake(false));

        function drawStar(f) {
            // a simple six-armed snowflake for the biggest flakes
            ctx.strokeStyle = 'rgba(125,170,214,' + f.a + ')';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            for (var k = 0; k < 3; k++) {
                var ang = (Math.PI / 3) * k + f.sway * 0.3;
                var dx = Math.cos(ang) * f.r * 1.8, dy = Math.sin(ang) * f.r * 1.8;
                ctx.moveTo(f.x - dx, f.y - dy);
                ctx.lineTo(f.x + dx, f.y + dy);
            }
            ctx.stroke();
        }

        var last = performance.now();
        function frame(now) {
            var dt = Math.min(now - last, 50); last = now;
            var f = dt / 16.7;
            ctx.clearRect(0, 0, W, H);
            for (var j = 0; j < flakes.length; j++) {
                var p = flakes[j];
                p.sway += p.swaySpeed * f;
                p.x += Math.sin(p.sway) * 0.5 * f;
                p.y += p.vy * f;
                if (p.y > H + 10 || p.x < -20 || p.x > W + 20) { flakes[j] = newFlake(true); continue; }
                if (p.star) { drawStar(p); continue; }
                ctx.beginPath();
                ctx.fillStyle = 'rgba(255,255,255,' + p.a + ')';
                ctx.strokeStyle = 'rgba(125,170,214,' + (p.a * 0.8) + ')';
                ctx.lineWidth = 1;
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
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
            addHats();
            if (!canvas) startCanvas();
        } else {
            if (strip) strip.style.display = 'none';
            if (!reopen) buildReopen();
            reopen.style.display = '';
            removeHats();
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
