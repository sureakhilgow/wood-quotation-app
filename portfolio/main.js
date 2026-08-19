/**
 * UKD Industries — Portfolio site behaviour
 *
 *   · theme toggle (remembered, falls back to the OS preference)
 *   · sticky header, mobile navigation, scroll spy
 *   · reveal-on-scroll (skipped when the visitor prefers reduced motion)
 *   · elevation drawings for the hero and service cards
 *   · project gallery: filtering + a detail dialog with deep links (#work/<id>)
 *   · enquiry form: client-side validation, POST /api/enquiries, email fallback
 */
(function () {
    'use strict';

    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ──────────────────────────────────────────────
    // Theme
    // ──────────────────────────────────────────────
    const THEME_KEY = 'ukd-theme';

    function applyTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        const toggle = $('#themeToggle');
        if (toggle) {
            toggle.setAttribute('aria-pressed', String(theme === 'dark'));
            toggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
        }
        const meta = $('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', theme === 'dark' ? '#14110e' : '#faf7f2');
    }

    function initTheme() {
        let stored = null;
        try { stored = localStorage.getItem(THEME_KEY); } catch (_) { /* storage blocked */ }
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        applyTheme(stored || (prefersDark ? 'dark' : 'light'));

        const toggle = $('#themeToggle');
        if (!toggle) return;
        toggle.addEventListener('click', () => {
            const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            applyTheme(next);
            try { localStorage.setItem(THEME_KEY, next); } catch (_) { /* storage blocked */ }
        });
    }

    // ──────────────────────────────────────────────
    // Header, navigation, scroll spy
    // ──────────────────────────────────────────────
    function initHeader() {
        const header = $('#siteHeader');
        const nav = $('#siteNav');
        const navToggle = $('#navToggle');

        const onScroll = () => header.classList.toggle('is-stuck', window.scrollY > 8);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });

        navToggle.addEventListener('click', () => {
            const open = nav.classList.toggle('is-open');
            navToggle.setAttribute('aria-expanded', String(open));
            navToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
        });

        nav.addEventListener('click', (e) => {
            if (e.target.tagName === 'A') {
                nav.classList.remove('is-open');
                navToggle.setAttribute('aria-expanded', 'false');
            }
        });

        // Scroll spy — highlight the section currently in view
        const links = $$('#siteNav a');
        const sections = links
            .map((a) => document.querySelector(a.getAttribute('href')))
            .filter(Boolean);

        if (!sections.length || !('IntersectionObserver' in window)) return;

        const spy = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                links.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === `#${entry.target.id}`));
            });
        }, { rootMargin: '-45% 0px -50% 0px' });

        sections.forEach((section) => spy.observe(section));
    }

    // ──────────────────────────────────────────────
    // Reveal on scroll
    // ──────────────────────────────────────────────
    function initReveal() {
        const items = $$('.reveal');
        if (reduceMotion || !('IntersectionObserver' in window)) {
            items.forEach((el) => el.classList.add('is-visible'));
            return;
        }
        const io = new IntersectionObserver((entries, obs) => {
            entries.forEach((entry) => {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-visible');
                obs.unobserve(entry.target);
            });
        }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

        items.forEach((el) => io.observe(el));
    }

    // ──────────────────────────────────────────────
    // Static elevations (hero + service cards)
    // ──────────────────────────────────────────────
    function initStaticElevations() {
        $$('[data-elevation]').forEach((el) => {
            let spec;
            try {
                spec = JSON.parse(el.dataset.elevation);
            } catch (err) {
                console.warn('Invalid data-elevation spec', err);
                return;
            }
            el.insertAdjacentHTML('afterbegin', window.UKD.elevation.render(spec));
        });
    }

    // ──────────────────────────────────────────────
    // Project gallery
    // ──────────────────────────────────────────────
    const gallery = {
        grid: null,
        empty: null,
        filter: 'all',

        init() {
            this.grid = $('#workGrid');
            this.empty = $('#workEmpty');
            if (!this.grid || !window.UKD.projects) return;

            this.grid.innerHTML = window.UKD.projects.map((p) => this.card(p)).join('');
            $$('.reveal', this.grid).forEach((el) => el.classList.add('is-visible'));

            this.grid.addEventListener('click', (e) => {
                const trigger = e.target.closest('.work-trigger');
                if (trigger) modal.open(trigger.dataset.id);
            });

            $$('.filter-bar .chip').forEach((chip) => {
                chip.addEventListener('click', () => {
                    $$('.filter-bar .chip').forEach((c) => c.classList.remove('is-active'));
                    chip.classList.add('is-active');
                    this.apply(chip.dataset.filter);
                });
            });
        },

        card(p) {
            const spec = Object.assign({}, p.spec, { compact: true });
            const dims = `${p.spec.H} × ${p.spec.W} × ${p.spec.D} ft`;
            return `
                <article class="work-card" data-type="${p.type}">
                    <div class="work-art">${window.UKD.elevation.render(spec)}</div>
                    <div class="work-body">
                        <span class="work-kicker">${escapeHtml(window.UKD.typeLabels[p.type] || '')} · ${escapeHtml(p.location)}</span>
                        <h3>
                            <button class="work-trigger" type="button" data-id="${escapeAttr(p.id)}"
                                    aria-haspopup="dialog">${escapeHtml(p.title)}</button>
                        </h3>
                        <p>${escapeHtml(p.summary)}</p>
                        <div class="spec-chips">
                            <span class="spec-chip">${dims}</span>
                            <span class="spec-chip">${escapeHtml(p.finish)}</span>
                        </div>
                    </div>
                </article>`;
        },

        apply(type) {
            this.filter = type;
            let shown = 0;
            $$('.work-card', this.grid).forEach((card) => {
                const match = type === 'all' || card.dataset.type === type;
                card.classList.toggle('is-hidden', !match);
                if (match) shown++;
            });
            this.empty.hidden = shown > 0;
        },
    };

    // ──────────────────────────────────────────────
    // Project dialog
    // ──────────────────────────────────────────────
    const modal = {
        el: null,
        body: null,
        lastFocus: null,

        init() {
            this.el = $('#projectModal');
            this.body = $('#modalBody');
            if (!this.el) return;

            this.el.addEventListener('click', (e) => {
                if (e.target.closest('[data-close-modal]')) this.close();
            });
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && !this.el.hidden) this.close();
            });
            // Back / forward moves between the gallery and an open project
            window.addEventListener('popstate', () => {
                const target = /^#work\/(.+)$/.exec(location.hash);
                if (target) this.open(decodeURIComponent(target[1]), true);
                else if (!this.el.hidden) this.close(true);
            });

            // Deep link: #work/<project-id>
            const match = /^#work\/(.+)$/.exec(location.hash);
            if (match) this.open(decodeURIComponent(match[1]), true);
        },

        open(id, fromHash) {
            const project = (window.UKD.projects || []).find((p) => p.id === id);
            if (!project) return;

            this.lastFocus = document.activeElement;
            this.body.innerHTML = this.content(project);
            this.el.hidden = false;
            document.body.classList.add('modal-open');
            $('.modal-close', this.el).focus();

            if (!fromHash) history.pushState({ project: id }, '', `#work/${encodeURIComponent(id)}`);
        },

        close(fromPopstate) {
            this.el.hidden = true;
            this.body.innerHTML = '';
            document.body.classList.remove('modal-open');
            if (!fromPopstate && location.hash.startsWith('#work/')) history.pushState(null, '', '#work');
            if (this.lastFocus && this.lastFocus.focus) this.lastFocus.focus();
        },

        content(p) {
            const area = window.UKD.elevation.panelArea(p.carcassSpec || p.spec);
            const hardware = p.hardware.map((h) => `<li>${escapeHtml(h)}</li>`).join('');
            return `
                <div class="modal-art">${window.UKD.elevation.render(p.spec)}</div>
                <div class="modal-detail">
                    <span class="work-kicker">${escapeHtml(window.UKD.typeLabels[p.type] || '')} · ${escapeHtml(p.location)}</span>
                    <h3 id="modalTitle">${escapeHtml(p.title)}</h3>
                    <p>${escapeHtml(p.detail)}</p>
                    <table class="spec-table">
                        <tbody>
                            <tr><th scope="row">Dimensions</th><td>${p.spec.H} × ${p.spec.W} × ${p.spec.D} ft <span class="fine">(H × W × D)</span></td></tr>
                            <tr><th scope="row">Sections</th><td>${(p.spec.partitions || 0) + 1}</td></tr>
                            <tr><th scope="row">Finish</th><td>${escapeHtml(p.finish)}</td></tr>
                            <tr><th scope="row">Approx. panel area</th><td>${area} sq ft</td></tr>
                            <tr><th scope="row">Timeline</th><td>${escapeHtml(p.timeline)}</td></tr>
                        </tbody>
                    </table>
                    <h4 class="detail-heading">Hardware &amp; accessories</h4>
                    <ul class="tick-list">${hardware}</ul>
                    <p class="fine" style="margin-top:1.25rem">
                        Panel area is measured from the elevation and excludes wastage; your quote states
                        wastage, hardware, labour, transport and GST as separate lines.
                    </p>
                    <a class="btn btn-primary btn-sm" href="#contact" data-close-modal style="margin-top:1.25rem">
                        Ask about something similar
                    </a>
                </div>`;
        },
    };

    // ──────────────────────────────────────────────
    // Enquiry form
    // ──────────────────────────────────────────────
    const FALLBACK_EMAIL = 'contact@ukdindustries.com';

    function validate(form) {
        // NB: read fields through form.elements — form.name is the form's own property.
        const fields = form.elements;
        const errors = {};
        const values = {
            name: fields.name.value.trim(),
            phone: fields.phone.value.trim(),
            email: fields.email.value.trim(),
            project_type: fields.project_type.value,
            city: fields.city.value.trim(),
            message: fields.message.value.trim(),
        };

        if (values.name.length < 2) errors.name = 'Please tell us your name.';
        if (values.phone.replace(/\D/g, '').length < 7) errors.phone = 'A number we can reach you on, please.';
        if (values.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email)) errors.email = 'That email address looks incomplete.';
        if (values.message.length < 10) errors.message = 'A line or two about the job helps us quote properly.';

        return { values, errors };
    }

    function showErrors(form, errors) {
        $$('.field-error', form).forEach((el) => { el.textContent = ''; });
        $$('input, textarea', form).forEach((el) => el.removeAttribute('aria-invalid'));

        Object.entries(errors).forEach(([field, message]) => {
            const target = $(`[data-error-for="${field}"]`, form);
            if (target) target.textContent = message;
            const input = form.elements[field];
            if (input) input.setAttribute('aria-invalid', 'true');
        });

        const first = Object.keys(errors)[0];
        if (first && form.elements[first]) form.elements[first].focus();
    }

    function initForm() {
        const form = $('#enquiryForm');
        if (!form) return;
        const status = $('#formStatus');
        const submit = $('#enquirySubmit');

        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            const { values, errors } = validate(form);
            showErrors(form, errors);
            status.textContent = '';
            status.className = 'form-status';
            if (Object.keys(errors).length) return;

            submit.disabled = true;
            submit.textContent = 'Sending…';

            try {
                const res = await fetch('/api/enquiries', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(values),
                });
                const payload = await res.json().catch(() => ({}));

                if (!res.ok || !payload.success) {
                    throw new Error(payload.error || `Request failed (${res.status})`);
                }

                form.reset();
                status.className = 'form-status is-ok';
                status.textContent = 'Thank you — your enquiry is with us. We usually reply within one working day.';
            } catch (err) {
                status.className = 'form-status is-error';
                status.innerHTML = 'We could not send that just now. Please email '
                    + `<a href="mailto:${FALLBACK_EMAIL}">${FALLBACK_EMAIL}</a> or call `
                    + '<a href="tel:+919876543210">+91 98765 43210</a>.';
                console.warn('Enquiry submission failed:', err);
            } finally {
                submit.disabled = false;
                submit.textContent = 'Send enquiry';
            }
        });
    }

    // ──────────────────────────────────────────────
    // Helpers
    // ──────────────────────────────────────────────
    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');
    }

    function escapeAttr(value) {
        return escapeHtml(value).replace(/"/g, '&quot;');
    }

    // ──────────────────────────────────────────────
    // Boot
    // ──────────────────────────────────────────────
    function boot() {
        initTheme();
        initHeader();
        initStaticElevations();
        gallery.init();
        modal.init();
        initForm();
        initReveal();

        const year = $('#year');
        if (year) year.textContent = String(new Date().getFullYear());
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
