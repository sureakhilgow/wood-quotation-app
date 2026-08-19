/**
 * UKD Industries — Elevation drawing engine (browser)
 *
 * Draws a scaled SVG elevation of a unit straight from its dimensions, the same
 * way the workshop drawings are set out. The three templates mirror the unit
 * types the quotation backend knows about (src/engine/panelGenerator.js):
 * wardrobe, tv_unit and kitchen_module.
 *
 *   UKD.elevation.render(spec)     → SVG markup string
 *   UKD.elevation.panelArea(spec)  → approximate panel area in sq ft
 *
 * All dimensions are in feet. Colours come from CSS custom properties so the
 * drawings follow the light/dark theme.
 *
 * Spec fields (all optional except type/H/W/D):
 *   type        'wardrobe' | 'tv_unit' | 'kitchen_module'
 *   H, W, D     carcass height, width, depth in feet
 *   partitions  vertical partitions (sections = partitions + 1)
 *   shelves     shelves per section
 *   drawers     drawer count (drawn in the last section)
 *   drawerHeight, loft, loftHeight, sliding          — wardrobe
 *   panelling, panelHeight, floating, openBays       — tv_unit
 *   base, wall, tall, hood, baseHeight, wallHeight   — kitchen_module
 *   compact     draw without dimension lines (for small cards)
 */
(function (global) {
    'use strict';

    // The drawing is sized to fit this box, then the viewBox is trimmed to it —
    // so the SVG carries the unit's own proportions and fills its frame.
    const MAX_DRAW = { w: 400, h: 320 };
    const PAD_FULL = { t: 26, r: 30, b: 50, l: 56 };
    const PAD_COMPACT = { t: 10, r: 10, b: 10, l: 10 };

    let seq = 0;

    // ──────────────────────────────────────────────
    // Drawing primitives
    // ──────────────────────────────────────────────
    const LINE = 'var(--draw-line)';
    const FILL = 'var(--draw-fill)';
    const FILL_2 = 'var(--draw-fill-2)';
    const DIM = 'var(--draw-dim)';

    function esc(value) {
        return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    function n(value) {
        return Math.round(value * 100) / 100;
    }

    function box(x, y, w, h, opts = {}) {
        const fill = opts.fill || FILL;
        const sw = opts.strokeWidth || 1.7;
        const rx = opts.rx === undefined ? 1.5 : opts.rx;
        const extra = opts.opacity ? ` opacity="${opts.opacity}"` : '';
        return `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(w, 0))}" height="${n(Math.max(h, 0))}" rx="${rx}" `
            + `fill="${fill}" stroke="${LINE}" stroke-width="${sw}"${extra}/>`;
    }

    function seg(x1, y1, x2, y2, opts = {}) {
        const sw = opts.strokeWidth || 1.1;
        const stroke = opts.stroke || LINE;
        const dash = opts.dash ? ` stroke-dasharray="${opts.dash}"` : '';
        const op = opts.opacity ? ` opacity="${opts.opacity}"` : '';
        return `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${stroke}" `
            + `stroke-width="${sw}" stroke-linecap="round"${dash}${op}/>`;
    }

    /** Small pull handle: a rounded bar, vertical by default. */
    function handle(x, y, length, vertical = true) {
        const thick = 2.6;
        return vertical
            ? `<rect x="${n(x - thick / 2)}" y="${n(y)}" width="${thick}" height="${n(length)}" rx="${thick / 2}" fill="${LINE}" opacity=".72"/>`
            : `<rect x="${n(x)}" y="${n(y - thick / 2)}" width="${n(length)}" height="${thick}" rx="${thick / 2}" fill="${LINE}" opacity=".72"/>`;
    }

    function text(x, y, value, opts = {}) {
        const anchor = opts.anchor || 'middle';
        const size = opts.size || 11;
        const fill = opts.fill || DIM;
        const rotate = opts.rotate ? ` transform="rotate(${opts.rotate} ${n(x)} ${n(y)})"` : '';
        const weight = opts.weight ? ` font-weight="${opts.weight}"` : '';
        return `<text x="${n(x)}" y="${n(y)}" text-anchor="${anchor}" font-size="${size}" `
            + `font-family="var(--font-body)" fill="${fill}" letter-spacing=".04em"${weight}${rotate}>${esc(value)}</text>`;
    }

    function defs(ctx) {
        return `<defs>
            <linearGradient id="shutter-${ctx.uid}" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="${FILL_2}"/>
                <stop offset="55%" stop-color="${FILL}"/>
                <stop offset="100%" stop-color="${FILL_2}"/>
            </linearGradient>
            <pattern id="grain-${ctx.uid}" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(90)">
                <rect width="7" height="7" fill="${FILL_2}"/>
                <path d="M0 3.5h7" stroke="${LINE}" stroke-width=".5" opacity=".22"/>
            </pattern>
        </defs>`;
    }

    /** Dimension lines: width below, height to the left, depth noted top-left. */
    function dimensions(ctx) {
        const { x0, y0, w, h, s } = ctx;
        const tick = 5;
        const yDim = y0 + h + 26;
        const xDim = x0 - 30;
        let out = '';

        // Width
        out += seg(x0, yDim, x0 + w, yDim, { stroke: DIM, strokeWidth: 1 });
        out += seg(x0, yDim - tick, x0, yDim + tick, { stroke: DIM, strokeWidth: 1 });
        out += seg(x0 + w, yDim - tick, x0 + w, yDim + tick, { stroke: DIM, strokeWidth: 1 });
        out += seg(x0, y0 + h + 4, x0, yDim - 6, { stroke: DIM, strokeWidth: .7, dash: '2 3' });
        out += seg(x0 + w, y0 + h + 4, x0 + w, yDim - 6, { stroke: DIM, strokeWidth: .7, dash: '2 3' });
        out += `<rect x="${n(x0 + w / 2 - 26)}" y="${n(yDim - 9)}" width="52" height="18" rx="4" fill="var(--draw-paper)"/>`;
        out += text(x0 + w / 2, yDim + 4, `${s.W} ft`);

        // Height (overall, including loft / panelling where present)
        out += seg(xDim, y0, xDim, y0 + h, { stroke: DIM, strokeWidth: 1 });
        out += seg(xDim - tick, y0, xDim + tick, y0, { stroke: DIM, strokeWidth: 1 });
        out += seg(xDim - tick, y0 + h, xDim + tick, y0 + h, { stroke: DIM, strokeWidth: 1 });
        out += `<rect x="${n(xDim - 9)}" y="${n(y0 + h / 2 - 26)}" width="18" height="52" rx="4" fill="var(--draw-paper)"/>`;
        out += text(xDim + 4, y0 + h / 2, `${n(ctx.totalH)} ft`, { rotate: -90 });

        // Depth note
        out += text(PAD_FULL.l - 34, 16, `DEPTH ${s.D} FT`, { anchor: 'start', size: 9.5, weight: '600' });
        return out;
    }

    // ──────────────────────────────────────────────
    // Template registry — one entry per unit type
    // ──────────────────────────────────────────────
    const TEMPLATES = {};

    /** Shared internals: partitions, shelves per section and a drawer stack. */
    function carcassInternals(ctx, top, height, opts) {
        const { X, Y, s } = ctx;
        const sections = (opts.partitions || 0) + 1;
        const sectionW = s.W / sections;
        const drawers = opts.drawers || 0;
        const drawerH = opts.drawerHeight || 0.55;
        const drawerZone = Math.min(drawers * drawerH, height * 0.55);
        let out = '';

        for (let i = 1; i < sections; i++) {
            out += seg(X(i * sectionW), Y(top), X(i * sectionW), Y(top + height), { strokeWidth: 1.5 });
        }

        for (let sIdx = 0; sIdx < sections; sIdx++) {
            const left = X(sIdx * sectionW) + 1;
            const right = X((sIdx + 1) * sectionW) - 1;
            const hasDrawers = drawers > 0 && sIdx === sections - 1;
            const shelfSpan = hasDrawers ? height - drawerZone : height;
            const shelves = opts.shelves || 0;

            for (let k = 1; k <= shelves; k++) {
                const y = Y(top + (shelfSpan / (shelves + 1)) * k);
                out += seg(left, y, right, y, { strokeWidth: 1.1, opacity: .85 });
            }

            if (hasDrawers) {
                for (let d = 0; d < drawers; d++) {
                    const dTop = Y(top + height - drawerZone + (drawerZone / drawers) * d);
                    const dH = (drawerZone / drawers) * ctx.scale;
                    out += box(left, dTop, right - left, dH, { fill: `url(#shutter-${ctx.uid})`, strokeWidth: 1.1 });
                    out += handle((left + right) / 2 - Math.min(18, (right - left) / 3), dTop + dH / 2, Math.min(36, (right - left) / 1.5), false);
                }
            }
        }
        return out;
    }

    // ── Wardrobe ──
    TEMPLATES.wardrobe = {
        height: (s) => s.H + (s.loft ? s.loftHeight : 0),
        draw(ctx) {
            const { X, Y, s } = ctx;
            const loftH = s.loft ? s.loftHeight : 0;
            const sections = s.partitions + 1;
            const sectionW = s.W / sections;
            let out = '';

            // Loft carcass sits on top of the main unit
            if (s.loft) {
                out += box(X(0), Y(0), ctx.w, loftH * ctx.scale, { fill: `url(#shutter-${ctx.uid})` });
                for (let i = 1; i < sections; i++) {
                    out += seg(X(i * sectionW), Y(0), X(i * sectionW), Y(loftH), { strokeWidth: 1.3 });
                }
                for (let i = 0; i < sections; i++) {
                    out += handle(X((i + 0.5) * sectionW) - 14, Y(loftH) - 9, 28, false);
                }
            }

            // Main carcass
            out += box(X(0), Y(loftH), ctx.w, s.H * ctx.scale, { fill: FILL });
            out += carcassInternals(ctx, loftH, s.H, s);

            if (s.sliding) {
                // Two sliding shutters on a track, one overlapping the other
                const trackY = Y(loftH) + 4;
                out += seg(X(0) + 3, trackY, X(s.W) - 3, trackY, { strokeWidth: .8, dash: '4 3', opacity: .7 });
                out += box(X(0) + 2, Y(loftH) + 7, ctx.w / 2 - 4, s.H * ctx.scale - 12,
                    { fill: `url(#grain-${ctx.uid})`, strokeWidth: 1.3, opacity: '.92' });
                out += handle(X(s.W / 2) - 12, Y(loftH + s.H / 2) - 22, 44);
            } else {
                // Hinged shutters: one per section, handles paired at the meeting stiles
                for (let i = 0; i < sections; i++) {
                    const hx = i % 2 === 0
                        ? X((i + 1) * sectionW) - 9   // handle on the right stile
                        : X(i * sectionW) + 9;        // ...facing its neighbour
                    out += handle(hx, Y(loftH + s.H / 2) - 24, 48);
                }
            }

            // Plinth
            out += seg(X(0) + 4, Y(loftH + s.H) - 4, X(s.W) - 4, Y(loftH + s.H) - 4, { strokeWidth: 1, opacity: .55 });
            return out;
        },
    };

    // ── TV / media unit ──
    TEMPLATES.tv_unit = {
        height: (s) => s.H + (s.panelling ? s.panelHeight : 0),
        draw(ctx) {
            const { X, Y, s } = ctx;
            const panelH = s.panelling ? s.panelHeight : 0;
            let out = '';

            if (s.panelling) {
                out += box(X(0), Y(0), ctx.w, panelH * ctx.scale, { fill: `url(#grain-${ctx.uid})` });
                const grooves = Math.max(3, Math.round(s.W / 1.1));
                for (let i = 1; i < grooves; i++) {
                    out += seg(X((s.W / grooves) * i), Y(0.12), X((s.W / grooves) * i), Y(panelH - 0.12),
                        { strokeWidth: .7, opacity: .5 });
                }
                // Screen
                const scrW = ctx.w * 0.52;
                const scrH = panelH * ctx.scale * 0.46;
                out += box(X(s.W / 2) - scrW / 2, Y(panelH * 0.42) - scrH / 2, scrW, scrH,
                    { fill: LINE, opacity: '.82', rx: 2.5, strokeWidth: 1 });
            }

            // Console carcass
            out += box(X(0), Y(panelH), ctx.w, s.H * ctx.scale, { fill: FILL });
            out += carcassInternals(ctx, panelH, s.H, s);

            // Open display bay is left unshuttered; closed sections get handles
            if (!s.openBays) {
                const sections = s.partitions + 1;
                const sectionW = s.W / sections;
                for (let i = 0; i < sections; i++) {
                    out += handle(X((i + 0.5) * sectionW) - 16, Y(panelH + 0.16), 32, false);
                }
            }

            // The floor note needs the wider padding of a full drawing
            if (s.floating && !s.compact) {
                const floorY = Y(panelH + s.H) + 14;
                out += seg(X(-0.15), floorY, X(s.W + 0.15), floorY, { stroke: DIM, strokeWidth: 1, dash: '6 4' });
                out += text(X(s.W) - 2, floorY + 13, 'FLOATING', { anchor: 'end', size: 9, weight: '600' });
            }
            return out;
        },
    };

    // ── Kitchen module run ──
    TEMPLATES.kitchen_module = {
        height: (s) => s.H,
        draw(ctx) {
            const { X, Y, s } = ctx;
            const counterT = 0.18;
            const baseH = s.baseHeight;
            const wallH = s.wallHeight;
            const wallTop = Math.max(0, s.H - baseH - counterT - s.backsplash - wallH);
            const tallW = s.tall ? Math.min(2, s.W / 3.5) : 0;
            const runW = s.W - tallW;
            let out = '';

            // Wall cabinets
            const wallModules = Math.max(1, s.wall);
            const wallModW = runW / wallModules;
            for (let i = 0; i < wallModules; i++) {
                const isHood = s.hood && i === Math.floor(wallModules / 2);
                if (isHood) {
                    const cx = X(i * wallModW + wallModW / 2);
                    const top = Y(wallTop);
                    const bottom = Y(wallTop + wallH);
                    const half = (wallModW * ctx.scale) / 2;
                    out += `<path d="M${n(cx - half * .42)} ${n(top)} L${n(cx + half * .42)} ${n(top)} `
                        + `L${n(cx + half)} ${n(bottom)} L${n(cx - half)} ${n(bottom)} Z" fill="${FILL_2}" `
                        + `stroke="${LINE}" stroke-width="1.5"/>`;
                    out += seg(cx - half * .8, bottom - 6, cx + half * .8, bottom - 6, { strokeWidth: .9, opacity: .6 });
                } else {
                    out += box(X(i * wallModW), Y(wallTop), wallModW * ctx.scale, wallH * ctx.scale,
                        { fill: `url(#shutter-${ctx.uid})`, strokeWidth: 1.5 });
                    out += handle(X(i * wallModW + wallModW / 2) - 16, Y(wallTop + wallH) - 8, 32, false);
                }
            }

            // Backsplash
            out += `<rect x="${n(X(0))}" y="${n(Y(wallTop + wallH))}" width="${n(runW * ctx.scale)}" `
                + `height="${n(s.backsplash * ctx.scale)}" fill="url(#grain-${ctx.uid})" opacity=".5"/>`;

            // Counter slab (overhangs the base run slightly)
            out += box(X(0) - 3, Y(s.H - baseH - counterT), runW * ctx.scale + 6, counterT * ctx.scale,
                { fill: LINE, opacity: '.55', rx: 1 });

            // Base run
            const baseModules = Math.max(1, s.base);
            const baseModW = runW / baseModules;
            for (let i = 0; i < baseModules; i++) {
                const x = X(i * baseModW);
                const y = Y(s.H - baseH);
                const mw = baseModW * ctx.scale;
                const mh = baseH * ctx.scale;
                out += box(x, y, mw, mh, { fill: FILL, strokeWidth: 1.5 });

                if (s.drawers > 0 && i === 0) {
                    for (let d = 0; d < s.drawers; d++) {
                        const dh = mh / s.drawers;
                        out += box(x + 2, y + dh * d + 2, mw - 4, dh - 4,
                            { fill: `url(#shutter-${ctx.uid})`, strokeWidth: 1 });
                        out += handle(x + mw / 2 - mw / 4, y + dh * d + dh / 2, mw / 2, false);
                    }
                } else {
                    out += seg(x + mw / 2, y + 4, x + mw / 2, y + mh - 4, { strokeWidth: 1, opacity: .55 });
                    out += handle(x + mw / 2 - 7, y + mh / 2 - 18, 36);
                    out += handle(x + mw / 2 + 7, y + mh / 2 - 18, 36);
                }
            }

            // Tall unit
            if (s.tall) {
                out += box(X(runW), Y(wallTop), tallW * ctx.scale, (s.H - wallTop) * ctx.scale,
                    { fill: `url(#shutter-${ctx.uid})`, strokeWidth: 1.7 });
                out += seg(X(runW) + 4, Y(s.H - baseH - counterT), X(s.W) - 4, Y(s.H - baseH - counterT),
                    { strokeWidth: 1, opacity: .5 });
                out += handle(X(runW + tallW) - 10, Y(s.H - baseH - 0.9), 46);
            }

            // Floor
            out += seg(X(-0.2), Y(s.H) + 1, X(s.W + 0.2), Y(s.H) + 1, { stroke: DIM, strokeWidth: 1.4 });
            return out;
        },
    };

    // ──────────────────────────────────────────────
    // Spec normalisation
    // ──────────────────────────────────────────────
    function withDefaults(spec) {
        const s = Object.assign({
            type: 'wardrobe',
            H: 7, W: 5, D: 1.5,
            partitions: 0,
            shelves: 0,
            drawers: 0,
            drawerHeight: 0.55,
            loft: false,
            loftHeight: 1.5,
            sliding: false,
            panelling: false,
            panelHeight: 3.5,
            floating: false,
            openBays: false,
            base: 3,
            wall: 3,
            tall: false,
            hood: false,
            baseHeight: 2.85,
            wallHeight: 2.4,
            backsplash: 1.6,
            compact: false,
        }, spec || {});

        // Keep the kitchen run inside its stated overall height
        if (s.type === 'kitchen_module') {
            const stacked = s.baseHeight + 0.18 + s.backsplash + s.wallHeight;
            if (stacked > s.H) s.backsplash = Math.max(0.6, s.H - s.baseHeight - 0.18 - s.wallHeight);
        }
        return s;
    }

    function describe(s) {
        const names = { wardrobe: 'wardrobe', tv_unit: 'media unit', kitchen_module: 'kitchen run' };
        const extras = [];
        if (s.partitions) extras.push(`${s.partitions} partition${s.partitions > 1 ? 's' : ''}`);
        if (s.shelves) extras.push(`${s.shelves} shelves per section`);
        if (s.drawers) extras.push(`${s.drawers} drawers`);
        if (s.loft) extras.push('a loft');
        return `Scale elevation drawing of a ${s.H} by ${s.W} foot ${names[s.type] || 'unit'}`
            + (extras.length ? ` with ${extras.join(', ')}` : '') + '.';
    }

    // ──────────────────────────────────────────────
    // Public API
    // ──────────────────────────────────────────────

    /**
     * Render a unit spec as an SVG elevation.
     * @param {object} spec
     * @returns {string} SVG markup
     */
    function render(spec) {
        const s = withDefaults(spec);
        const template = TEMPLATES[s.type] || TEMPLATES.wardrobe;
        const pad = s.compact ? PAD_COMPACT : PAD_FULL;
        const totalH = template.height(s);
        const scale = Math.min(MAX_DRAW.w / s.W, MAX_DRAW.h / totalH);
        const w = s.W * scale;
        const h = totalH * scale;
        const x0 = pad.l;
        const y0 = pad.t;
        const vbW = w + pad.l + pad.r;
        const vbH = h + pad.t + pad.b;

        const ctx = {
            s, scale, w, h, totalH, x0, y0, vbW, vbH,
            uid: ++seq,
            X: (ft) => x0 + ft * scale,
            Y: (ft) => y0 + ft * scale,
        };

        const body = defs(ctx) + template.draw(ctx) + (s.compact ? '' : dimensions(ctx));
        return `<svg viewBox="0 0 ${n(vbW)} ${n(vbH)}" role="img" aria-label="${esc(describe(s))}" `
            + `preserveAspectRatio="xMidYMid meet">${body}</svg>`;
    }

    /**
     * Approximate finished panel area for a unit, using the same panel break-down
     * as the quotation engine (sides, top, bottom, back, partitions, shutter,
     * shelves, drawer boxes and the loft carcass where present).
     * @param {object} spec
     * @returns {number} area in sq ft, to 2 decimals
     */
    function panelArea(spec) {
        const s = withDefaults(spec);
        const sections = s.partitions + 1;
        const sectionW = s.W / sections;

        let area = 2 * (s.H * s.D)      // sides
            + s.W * s.D                 // top
            + s.W * s.D                 // bottom
            + s.H * s.W                 // back
            + s.partitions * (s.H * s.D)
            + s.H * s.W;                // shutter

        area += s.shelves * sections * (sectionW * s.D);

        for (let i = 0; i < s.drawers; i++) {
            area += 2 * (s.drawerHeight * s.D)   // sides
                + 2 * (s.drawerHeight * sectionW) // front + back
                + sectionW * s.D                  // bottom
                + s.drawerHeight * sectionW;      // face
        }

        if (s.type === 'wardrobe' && s.loft) {
            area += 2 * (s.loftHeight * s.D) + 2 * (s.W * s.D) + 2 * (s.loftHeight * s.W);
        }

        return Math.round(area * 100) / 100;
    }

    global.UKD = global.UKD || {};
    global.UKD.elevation = { render, panelArea, TEMPLATES };
})(window);
