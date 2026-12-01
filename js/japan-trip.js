// ===== PROJETO: VIAGEM JAPÃO 2027 =====
// Painel de planejamento da viagem: pré-viagem (documentos/malas), rota completa de transportes,
// roteiro dia a dia e desejos por cidade (com mapa). Cada item tem status
// OK / Falta comprar / Comprar na hora, descrição do processo e 1 imagem de comprovante.
//
// Firestore:
//   japan2027/{itemId}          itens (kind: prep | transport | activity) — sem imagem
//   japan2027_receipts/{itemId} { image: dataURL } — comprovante, carregado so ao abrir o item
//   japan2027_meta/seed         marca que os dados iniciais ja foram gravados
// Dados iniciais em js/japan-trip-seed.js. Abre pelo menu ⚙ > Projetos, pela barra do tablet ou por index.html#japao.

(function() {
    'use strict';

    const COL = 'japan2027';
    const COL_RECEIPTS = 'japan2027_receipts';
    const COL_META = 'japan2027_meta';
    const SEED = window.JP27_SEED;
    const TRIP_START = '2027-01-16';

    const STATUS = ['falta', 'nahora', 'ok'];
    const STATUS_LABEL = {
        ok: 'OK',
        falta: 'Falta comprar',
        nahora: 'Comprar na hora'
    };
    const STATUS_LABEL_PREP = { ok: 'OK', falta: 'Pendente', nahora: 'Resolver lá' };
    const MODES = {
        aviao: { icon: '✈️', label: 'Avião' },
        shinkansen: { icon: '🚄', label: 'Shinkansen' },
        trem: { icon: '🚆', label: 'Trem' },
        metro: { icon: '🚇', label: 'Metrô' },
        onibus: { icon: '🚌', label: 'Ônibus' },
        carro: { icon: '🚗', label: 'Carro / Uber' },
        taxi: { icon: '🚕', label: 'Táxi' },
        ape: { icon: '🚶', label: 'A pé' }
    };
    const PERIODS = { manha: 'Manhã', tarde: 'Tarde', noite: 'Noite' };
    const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    const TABS = [
        { key: 'resumo', label: 'Resumo' },
        { key: 'prep', label: 'Pré-viagem' },
        { key: 'rota', label: 'Rota' },
        { key: 'roteiro', label: 'Dia a dia' },
        { key: 'desejos', label: 'Desejos' }
    ];

    // ===== ESTADO =====
    let overlay = null, body = null, modalEl = null;
    let items = {};          // id -> item
    let loaded = false;
    let unsub = null;
    let tab = 'resumo';
    let cityTab = 'tokyo';
    let showPortugal = false;
    let wishFilter = 'all';  // all | falta | nahora | ok | semdia
    let modal = null;        // { item, isNew, receipt: undefined | dataURL | null(removida), receiptLoaded }
    let leafletPromise = null, map = null, mapEl = null, mapLayer = null, mapCity = null;

    try {
        tab = localStorage.getItem('jp27-tab') || tab;
        cityTab = localStorage.getItem('jp27-city') || cityTab;
        showPortugal = localStorage.getItem('jp27-pt') === '1';
    } catch (e) { /* sem storage */ }

    // ===== UTIL =====
    const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const linkify = s => esc(s).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener">link</a>').replace(/\n/g, '<br>');
    function parseDate(iso) { const [y, m, d] = iso.split('-').map(Number); return new Date(y, m - 1, d); }
    function fmtDay(iso) { if (!iso) return ''; const d = parseDate(iso); return WEEKDAYS[d.getDay()] + ' ' + String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); }
    function fmtShort(iso) { if (!iso) return ''; const d = parseDate(iso); return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0'); }
    function todayISO() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    function daysBetween(a, b) { return Math.round((parseDate(b) - parseDate(a)) / 86400000); }
    const cityByKey = k => SEED.cities.find(c => c.key === k);
    const dayByDate = iso => SEED.days.find(d => d.date === iso);
    const statusLabel = it => (it.kind === 'prep' ? STATUS_LABEL_PREP : STATUS_LABEL)[it.status] || it.status;
    const all = kind => Object.values(items).filter(it => !kind || it.kind === kind);
    function mapsUrl(it) {
        if (it.url && /google\.[^/]+\/maps|goo\.gl|maps\.app/.test(it.url)) return it.url;
        if (it.lat != null && it.lng != null) return 'https://www.google.com/maps/search/?api=1&query=' + it.lat + ',' + it.lng;
        const c = cityByKey(it.city);
        return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(it.title + ' ' + (c ? c.name : '') + ' Japan');
    }
    function legSort(a, b) {
        return (a.date || '9').localeCompare(b.date || '9') || (a.time || '99:99').localeCompare(b.time || '99:99') || a.id.localeCompare(b.id);
    }
    function counts(list) {
        const c = { ok: 0, falta: 0, nahora: 0, total: list.length };
        list.forEach(it => { c[it.status] = (c[it.status] || 0) + 1; });
        return c;
    }
    function bar(c) {
        if (!c.total) return '<div class="jp-bar"></div>';
        const pct = k => (100 * c[k] / c.total).toFixed(1) + '%';
        return '<div class="jp-bar" title="' + c.ok + ' OK · ' + c.nahora + ' na hora · ' + c.falta + ' falta">' +
            '<span class="jp-bar-ok" style="width:' + pct('ok') + '"></span>' +
            '<span class="jp-bar-nahora" style="width:' + pct('nahora') + '"></span>' +
            '<span class="jp-bar-falta" style="width:' + pct('falta') + '"></span></div>';
    }
    function pill(it) {
        return '<button class="jp-pill jp-st-' + esc(it.status) + '" data-act="cycle" data-id="' + esc(it.id) + '" title="Toque para trocar o status">' + esc(statusLabel(it)) + '</button>';
    }
    function toast(msg) {
        const t = document.createElement('div');
        t.className = 'jp-toast';
        t.textContent = msg;
        (overlay || document.body).appendChild(t);
        setTimeout(() => t.remove(), 2600);
    }

    // ===== FIRESTORE =====
    function subscribe() {
        if (unsub || typeof db === 'undefined') return;
        unsub = db.collection(COL).onSnapshot(async snap => {
            if (snap.empty && !loaded) {
                const seeded = await maybeSeed();
                if (seeded) return; // o proximo snapshot traz os dados
            }
            const next = {};
            snap.forEach(doc => { next[doc.id] = Object.assign({ id: doc.id }, doc.data()); });
            items = next;
            loaded = true;
            render();
        }, err => {
            console.error('japan2027:', err);
            body.innerHTML = '<div class="jp-empty">Não consegui carregar do Firestore: ' + esc(err.message) + '</div>';
        });
    }
    async function maybeSeed() {
        try {
            const meta = await db.collection(COL_META).doc('seed').get();
            if (meta.exists) return false;
            const batch = db.batch();
            SEED.items.forEach(it => batch.set(db.collection(COL).doc(it.id), Object.assign({}, it, { updatedAt: Date.now() })));
            batch.set(db.collection(COL_META).doc('seed'), { at: Date.now(), count: SEED.items.length });
            await batch.commit();
            return true;
        } catch (e) {
            console.error('seed japan2027', e);
            return false;
        }
    }
    function saveItem(it) {
        const data = Object.assign({}, it, { updatedAt: Date.now() });
        delete data.id;
        items[it.id] = it; // otimista
        render();
        return db.collection(COL).doc(it.id).set(data).catch(e => { console.error(e); toast('Erro ao salvar: ' + e.message); });
    }

    // ===== OVERLAY =====
    function build() {
        overlay = document.createElement('div');
        overlay.id = 'jp-overlay';
        overlay.innerHTML =
            '<header class="jp-top">' +
                '<div class="jp-top-row">' +
                    '<div class="jp-title"><span class="jp-hanko">旅</span><div><h1>Japão 2027</h1><p id="jp-sub"></p></div></div>' +
                    '<button class="jp-close" data-act="close" aria-label="Fechar">&times;</button>' +
                '</div>' +
                '<nav class="jp-tabs" id="jp-tabs"></nav>' +
            '</header>' +
            '<main class="jp-body" id="jp-body"></main>';
        document.body.appendChild(overlay);
        body = overlay.querySelector('#jp-body');
        overlay.addEventListener('click', onClick);
        overlay.addEventListener('change', onChange);
    }
    function openOverlay() {
        if (!overlay) build();
        overlay.classList.add('open');
        document.body.classList.add('jp-lock');
        if (location.hash !== '#japao') history.replaceState(null, '', '#japao');
        subscribe();
        render();
    }
    function closeOverlay() {
        if (!overlay || !overlay.classList.contains('open')) return;
        closeModal();
        overlay.classList.remove('open');
        document.body.classList.remove('jp-lock');
        if (unsub) { unsub(); unsub = null; }
        if (location.hash === '#japao') history.replaceState(null, '', location.pathname + location.search);
    }

    // ===== RENDER =====
    function render() {
        if (!overlay || !overlay.classList.contains('open')) return;
        const left = daysBetween(todayISO(), TRIP_START);
        const sub = overlay.querySelector('#jp-sub');
        sub.textContent = '16/01 → 04/02 · Tóquio, Hakuba, Osaka, Kyoto, Nara, Fuji · ' +
            (left > 0 ? 'faltam ' + left + ' dias' : left === 0 ? 'é hoje!' : 'boa viagem!');
        overlay.querySelector('#jp-tabs').innerHTML = TABS.map(t =>
            '<button class="jp-tab' + (t.key === tab ? ' active' : '') + '" data-act="tab" data-tab="' + t.key + '">' + t.label + '</button>').join('');

        if (!loaded) { body.innerHTML = '<div class="jp-empty">Carregando o planejamento…</div>'; return; }

        // Mantem o elemento do mapa vivo entre renders
        if (mapEl && mapEl.parentNode) mapEl.parentNode.removeChild(mapEl);
        const fn = { resumo: renderResumo, prep: renderPrep, rota: renderRota, roteiro: renderRoteiro, desejos: renderDesejos }[tab] || renderResumo;
        body.innerHTML = fn();
        if (tab === 'desejos') mountMap();
    }

    // ---------- Resumo ----------
    function renderResumo() {
        const prep = counts(all('prep'));
        const legs = counts(all('transport').filter(t => showPortugal || t.group !== 'portugal'));
        const acts = all('activity');
        const actC = counts(acts);
        const planned = acts.filter(a => a.date).length;
        const tile = (label, c, tabKey, extra) =>
            '<button class="jp-tile" data-act="tab" data-tab="' + tabKey + '">' +
                '<span class="jp-tile-label">' + label + '</span>' +
                '<span class="jp-tile-num">' + c.ok + '<small>/' + c.total + ' OK</small></span>' + bar(c) +
                '<span class="jp-tile-foot">' + (extra || (c.falta + ' faltando · ' + c.nahora + ' na hora')) + '</span>' +
            '</button>';

        const today = todayISO();
        const pending = Object.values(items).filter(it => it.status === 'falta');
        const withDl = pending.filter(it => it.deadline).sort((a, b) => a.deadline.localeCompare(b.deadline));
        const noDl = pending.filter(it => !it.deadline);
        const kindName = { prep: 'Pré-viagem', transport: 'Transporte', activity: 'Desejo' };
        const row = it => {
            const d = it.deadline ? daysBetween(today, it.deadline) : null;
            const when = d == null ? '' : d < 0 ? '<span class="jp-dl late">venceu ' + fmtShort(it.deadline) + '</span>'
                : d <= 7 ? '<span class="jp-dl soon">até ' + fmtShort(it.deadline) + ' · ' + d + 'd</span>'
                : '<span class="jp-dl">até ' + fmtShort(it.deadline) + '</span>';
            const title = it.kind === 'transport' ? (it.from + ' → ' + it.to) : it.title;
            return '<li class="jp-todo" data-act="open" data-id="' + esc(it.id) + '">' +
                '<span class="jp-todo-kind">' + kindName[it.kind] + '</span><span class="jp-todo-title">' + esc(title) + '</span>' + when + '</li>';
        };

        return '<section class="jp-tiles">' +
                tile('Pré-viagem', prep, 'prep') +
                tile('Transportes', legs, 'rota') +
                tile('Desejos resolvidos', actC, 'desejos', planned + ' de ' + acts.length + ' já têm dia') +
            '</section>' +
            '<section class="jp-card"><h2>Rota</h2>' + routeStrip() + '</section>' +
            '<section class="jp-card"><h2>Prazos <small>o que falta comprar/resolver, por data</small></h2>' +
                (withDl.length ? '<ul class="jp-todos">' + withDl.map(row).join('') + '</ul>' : '<p class="jp-muted">Nada com prazo.</p>') +
            '</section>' +
            '<section class="jp-card"><h2>Pendências sem prazo <small>' + noDl.length + '</small></h2>' +
                '<ul class="jp-todos">' + noDl.sort((a, b) => a.kind.localeCompare(b.kind)).map(row).join('') + '</ul>' +
            '</section>';
    }

    // Faixa macro: Piracicaba → GRU → ... → Piracicaba, cor pelo pior status dos trechos de cada etapa
    function routeStrip() {
        const stops = [
            { name: 'Piracicaba', legs: ['t01'] },
            { name: 'São Paulo · GRU', legs: ['t02', 't03'] },
            { name: 'Istambul', legs: ['t04'] },
            { name: 'Tóquio', legs: ['t05', 't06'], from: '17/01' },
            { name: 'Hakuba', legs: ['t07', 't08', 't09', 't10'], from: '21/01' },
            { name: 'Osaka', legs: ['t11', 't12', 't13', 't14', 't15', 't16', 't17', 't18'], from: '24/01' },
            { name: 'Fuji · Hakone', legs: ['t19', 't20', 't21', 't22', 't23'], from: '29/01' },
            { name: 'Tóquio', legs: ['t24', 't25'], from: '31/01' },
            { name: 'Istambul', legs: ['t26', 't27'], from: '04/02' },
            { name: 'Piracicaba', legs: ['t28'], from: '04/02' }
        ];
        return '<ol class="jp-strip">' + stops.map(s => {
            const ls = s.legs.map(id => items[id]).filter(Boolean);
            const st = ls.some(l => l.status === 'falta') ? 'falta' : ls.some(l => l.status === 'nahora') ? 'nahora' : 'ok';
            return '<li class="jp-strip-stop jp-st-' + st + '" data-act="tab" data-tab="rota"><span class="jp-strip-dot"></span>' +
                '<span class="jp-strip-name">' + esc(s.name) + '</span>' + (s.from ? '<span class="jp-strip-date">' + s.from + '</span>' : '') + '</li>';
        }).join('') + '</ol>';
    }

    // ---------- Pré-viagem ----------
    function renderPrep() {
        const list = all('prep');
        const groups = [];
        list.forEach(it => { if (!groups.includes(it.group)) groups.push(it.group); });
        const order = ['Documentos e entrada', 'Passagens e hospedagens', 'Malas e bagagem', 'Dinheiro e celular'];
        groups.sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));
        return '<div class="jp-toolbar"><span class="jp-muted">Toque no status para trocar · toque no item para detalhes e comprovante</span>' +
                '<button class="jp-btn" data-act="new" data-kind="prep">+ Novo item</button></div>' +
            groups.map(g => {
                const gl = list.filter(it => it.group === g).sort((a, b) => STATUS.indexOf(a.status) - STATUS.indexOf(b.status) || a.title.localeCompare(b.title));
                return '<section class="jp-card"><h2>' + esc(g) + ' <small>' + gl.filter(i => i.status === 'ok').length + '/' + gl.length + '</small></h2>' + bar(counts(gl)) +
                    '<ul class="jp-rows">' + gl.map(it =>
                        '<li class="jp-row" data-act="open" data-id="' + esc(it.id) + '">' +
                            '<div class="jp-row-main"><span class="jp-row-title">' + esc(it.title) + (it.hasReceipt ? ' <span class="jp-clip" title="Tem comprovante">📎</span>' : '') + '</span>' +
                            (it.notes ? '<span class="jp-row-notes">' + esc(it.notes) + '</span>' : '') + '</div>' +
                            (it.deadline && it.status !== 'ok' ? '<span class="jp-dl">até ' + fmtShort(it.deadline) + '</span>' : '') +
                            pill(it) + '</li>').join('') + '</ul></section>';
            }).join('');
    }

    // ---------- Rota ----------
    function legCard(t, compact) {
        const m = MODES[t.mode] || { icon: '•', label: t.mode };
        return '<li class="jp-leg' + (t.group === 'portugal' ? ' jp-leg-pt' : '') + (compact ? ' compact' : '') + '" data-act="open" data-id="' + esc(t.id) + '">' +
            '<span class="jp-leg-icon" title="' + esc(m.label) + '">' + m.icon + '</span>' +
            '<div class="jp-leg-main">' +
                '<span class="jp-leg-time">' + esc(t.time || 'horário a definir') + (t.arrival ? ' → ' + esc(t.arrival) : '') + ' · ' + esc(m.label) +
                    (t.group === 'portugal' ? ' · <b>Bode & Giu</b>' : '') + (t.hasReceipt ? ' · 📎' : '') + '</span>' +
                '<span class="jp-leg-route">' + esc(t.from) + ' <b>→</b> ' + esc(t.to) + '</span>' +
                (!compact && t.notes ? '<span class="jp-row-notes">' + esc(t.notes) + '</span>' : '') +
            '</div>' + pill(t) + '</li>';
    }
    function renderRota() {
        const legs = all('transport').filter(t => showPortugal || t.group !== 'portugal').sort(legSort);
        const byDate = {};
        legs.forEach(t => { (byDate[t.date || ''] = byDate[t.date || ''] || []).push(t); });
        const dates = Object.keys(byDate).sort((a, b) => (a || '9').localeCompare(b || '9'));
        return '<section class="jp-card">' + routeStrip() + bar(counts(legs)) + '</section>' +
            '<div class="jp-toolbar">' +
                '<label class="jp-check"><input type="checkbox" data-act="toggle-pt"' + (showPortugal ? ' checked' : '') + '> Mostrar trechos de Bode & Giu (Porto)</label>' +
                '<button class="jp-btn" data-act="new" data-kind="transport">+ Novo trecho</button>' +
            '</div>' +
            '<div class="jp-timeline">' + dates.map(d => {
                const day = dayByDate(d);
                return '<section class="jp-tl-day"><h3><span>' + (d ? fmtDay(d) : 'Sem data') + '</span>' + (day ? ' ' + esc(day.label) : '') + '</h3>' +
                    '<ul class="jp-legs">' + byDate[d].map(t => legCard(t)).join('') + '</ul></section>';
            }).join('') + '</div>';
    }

    // ---------- Dia a dia ----------
    function lodgingFor(iso) { return SEED.lodgings.find(l => iso >= l.from && iso < l.to); }
    function actChip(a) {
        return '<li class="jp-act" data-act="open" data-id="' + esc(a.id) + '">' +
            '<span class="jp-act-title">' + esc(a.title) + (a.hasReceipt ? ' 📎' : '') + '</span>' + pill(a) +
            '<button class="jp-x" data-act="unassign" data-id="' + esc(a.id) + '" title="Tirar deste dia">×</button></li>';
    }
    function renderRoteiro() {
        const acts = all('activity');
        const legs = all('transport').filter(t => showPortugal || t.group !== 'portugal');
        return '<p class="jp-muted jp-intro">Cada dia mostra os trechos de transporte e os desejos marcados para ele. Use "Adicionar desejo" para decidir o que fazer em cada dia.</p>' +
            SEED.days.map(day => {
                const city = day.city ? cityByKey(day.city) : null;
                const lodge = lodgingFor(day.date);
                const dayLegs = legs.filter(t => t.date === day.date).sort(legSort);
                const dayActs = acts.filter(a => a.date === day.date);
                const byP = p => dayActs.filter(a => (a.period || '') === p);
                const unassigned = acts.filter(a => !a.date);
                const sameCity = unassigned.filter(a => day.city && a.city === day.city);
                const others = unassigned.filter(a => !day.city || a.city !== day.city);
                const options = (sameCity.length ? '<optgroup label="' + esc(city ? city.name : '') + '">' + sameCity.map(a => '<option value="' + esc(a.id) + '">' + esc(a.title) + '</option>').join('') + '</optgroup>' : '') +
                    (others.length ? '<optgroup label="Outras cidades">' + others.map(a => '<option value="' + esc(a.id) + '">' + esc((cityByKey(a.city) || {}).name || '') + ' · ' + esc(a.title) + '</option>').join('') + '</optgroup>' : '');
                return '<section class="jp-card jp-day' + (day.date === todayISO() ? ' today' : '') + '">' +
                    '<header class="jp-day-head"><span class="jp-day-date">' + fmtDay(day.date) + '</span>' +
                        '<span class="jp-day-label">' + esc(day.label) + '</span>' + (city ? '<span class="jp-day-jp">' + esc(city.jp) + '</span>' : '') + '</header>' +
                    (lodge ? '<p class="jp-day-lodge">🏠 ' + esc(lodge.name) + '</p>' : '') +
                    (dayLegs.length ? '<ul class="jp-legs">' + dayLegs.map(t => legCard(t, true)).join('') + '</ul>' : '') +
                    ['manha', 'tarde', 'noite', ''].map(p => {
                        const l = byP(p);
                        if (!l.length) return '';
                        return '<div class="jp-period"><span class="jp-period-label">' + (PERIODS[p] || 'Sem período') + '</span><ul class="jp-acts">' + l.map(actChip).join('') + '</ul></div>';
                    }).join('') +
                    (day.city ? '<select class="jp-assign" data-act="assign" data-date="' + day.date + '"><option value="">+ Adicionar desejo a este dia…</option>' + options + '</select>' : '') +
                '</section>';
            }).join('');
    }

    // ---------- Desejos ----------
    function renderDesejos() {
        const acts = all('activity');
        const chips = SEED.cities.map(c => {
            const l = acts.filter(a => a.city === c.key);
            const ok = l.filter(a => a.status === 'ok').length;
            return '<button class="jp-chip' + (c.key === cityTab ? ' active' : '') + '" data-act="city" data-city="' + c.key + '">' +
                esc(c.name) + ' <small>' + ok + '/' + l.length + '</small></button>';
        }).join('');
        const filters = [['all', 'Todos'], ['falta', 'Falta comprar'], ['nahora', 'Comprar na hora'], ['ok', 'OK'], ['semdia', 'Sem dia']];
        let list = acts.filter(a => a.city === cityTab);
        const cityC = counts(list);
        if (wishFilter === 'semdia') list = list.filter(a => !a.date);
        else if (wishFilter !== 'all') list = list.filter(a => a.status === wishFilter);
        list.sort((a, b) => (a.date || '9').localeCompare(b.date || '9') || Object.keys(PERIODS).indexOf(a.period) - Object.keys(PERIODS).indexOf(b.period) || a.title.localeCompare(b.title));
        const city = cityByKey(cityTab);
        const dayOpts = sel => '<option value="">Sem dia</option>' + SEED.days.filter(d => d.city).map(d =>
            '<option value="' + d.date + '"' + (d.date === sel ? ' selected' : '') + '>' + fmtDay(d.date) + ' · ' + esc(d.label) + '</option>').join('');
        const lodges = SEED.lodgings.filter(l => l.city === cityTab);

        return '<nav class="jp-chips">' + chips + '</nav>' +
            '<div class="jp-wish-head"><h2>' + esc(city.name) + ' <span class="jp-day-jp">' + esc(city.jp) + '</span></h2>' + bar(cityC) + '</div>' +
            '<div id="jp-map-slot"></div>' +
            (lodges.length ? '<p class="jp-muted jp-lodges">' + lodges.map(l => '🏠 ' + esc(l.name) + ' (' + fmtShort(l.from) + ' → ' + fmtShort(l.to) + ')').join(' · ') + '</p>' : '') +
            '<div class="jp-toolbar"><div class="jp-filters">' + filters.map(f =>
                '<button class="jp-filter' + (f[0] === wishFilter ? ' active' : '') + '" data-act="filter" data-filter="' + f[0] + '">' + f[1] + '</button>').join('') + '</div>' +
                '<button class="jp-btn" data-act="new" data-kind="activity">+ Novo desejo</button></div>' +
            (list.length ? '<ul class="jp-wishes">' + list.map(a =>
                '<li class="jp-wish" data-act="open" data-id="' + esc(a.id) + '">' +
                    '<div class="jp-wish-top"><span class="jp-wish-title">' + esc(a.title) + (a.hasReceipt ? ' 📎' : '') + '</span>' + pill(a) + '</div>' +
                    (a.notes ? '<p class="jp-row-notes">' + esc(a.notes) + '</p>' : '') +
                    '<div class="jp-wish-foot">' +
                        '<select class="jp-mini" data-act="set-date" data-id="' + esc(a.id) + '">' + dayOpts(a.date) + '</select>' +
                        '<select class="jp-mini" data-act="set-period" data-id="' + esc(a.id) + '"><option value="">Período</option>' +
                            Object.keys(PERIODS).map(p => '<option value="' + p + '"' + (a.period === p ? ' selected' : '') + '>' + PERIODS[p] + '</option>').join('') + '</select>' +
                        '<a class="jp-maplink" href="' + esc(mapsUrl(a)) + '" target="_blank" rel="noopener" data-act="noop">📍 Maps</a>' +
                        (a.deadline && a.status === 'falta' ? '<span class="jp-dl">até ' + fmtShort(a.deadline) + '</span>' : '') +
                    '</div></li>').join('') + '</ul>' : '<div class="jp-empty">Nenhum desejo nesse filtro.</div>');
    }

    // ===== MAPA (Leaflet, carregado so quando precisa) =====
    function loadLeaflet() {
        if (window.L) return Promise.resolve();
        if (leafletPromise) return leafletPromise;
        leafletPromise = new Promise((resolve, reject) => {
            const css = document.createElement('link');
            css.rel = 'stylesheet';
            css.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
            document.head.appendChild(css);
            const s = document.createElement('script');
            s.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
            s.onload = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
        });
        return leafletPromise;
    }
    function mountMap() {
        const slot = body.querySelector('#jp-map-slot');
        if (!slot) return;
        if (!mapEl) {
            mapEl = document.createElement('div');
            mapEl.className = 'jp-map';
        }
        slot.appendChild(mapEl);
        loadLeaflet().then(() => {
            if (!mapEl.isConnected) return;
            if (!map) {
                map = L.map(mapEl, { scrollWheelZoom: false, attributionControl: true });
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    maxZoom: 18, attribution: '&copy; OpenStreetMap'
                }).addTo(map);
                mapLayer = L.layerGroup().addTo(map);
            }
            map.invalidateSize();
            drawMarkers();
        }).catch(() => { mapEl.innerHTML = '<div class="jp-empty">Mapa indisponível (sem conexão?)</div>'; });
    }
    function drawMarkers() {
        const city = cityByKey(cityTab);
        mapLayer.clearLayers();
        const colors = { ok: '#5fae6a', nahora: '#e0a43a', falta: '#e05a4a' };
        const pts = [];
        all('activity').filter(a => a.city === cityTab && a.lat != null && a.lng != null).forEach(a => {
            const m = L.circleMarker([a.lat, a.lng], { radius: 8, color: '#1a0f0a', weight: 2, fillColor: colors[a.status] || '#999', fillOpacity: 0.95 });
            m.bindTooltip(esc(a.title) + (a.date ? ' · ' + fmtDay(a.date) : ''), { direction: 'top' });
            m.on('click', () => openModal(a.id));
            m.addTo(mapLayer);
            pts.push([a.lat, a.lng]);
        });
        SEED.lodgings.filter(l => l.city === cityTab && l.lat != null).forEach(l => {
            const icon = L.divIcon({ className: 'jp-lodge-icon', html: '🏠', iconSize: [28, 28], iconAnchor: [14, 14] });
            L.marker([l.lat, l.lng], { icon }).bindPopup('<b>' + esc(l.name) + '</b><br>' + fmtShort(l.from) + ' → ' + fmtShort(l.to) + '<br>' + esc(l.info) +
                (l.url ? '<br><a href="' + esc(l.url) + '" target="_blank" rel="noopener">Ver no Airbnb</a>' : '')).addTo(mapLayer);
            pts.push([l.lat, l.lng]);
        });
        if (mapCity !== cityTab) {
            mapCity = cityTab;
            if (pts.length > 1) map.fitBounds(pts, { padding: [24, 24], maxZoom: 14 });
            else map.setView(city.center, city.zoom);
        }
    }

    // ===== MODAL DE EDICAO =====
    function openModal(id, kind) {
        const isNew = !id;
        const base = isNew ? newItem(kind) : JSON.parse(JSON.stringify(items[id]));
        if (!base) return;
        modal = { item: base, isNew, receipt: undefined, receiptLoaded: !base.hasReceipt };
        modalEl = document.createElement('div');
        modalEl.className = 'jp-modal-overlay';
        modalEl.addEventListener('click', e => { if (e.target === modalEl) closeModal(); });
        overlay.appendChild(modalEl);
        renderModal();
        if (base.hasReceipt) {
            db.collection(COL_RECEIPTS).doc(base.id).get().then(d => {
                if (!modal || modal.item.id !== base.id) return;
                modal.receiptLoaded = true;
                modal.loadedImage = d.exists ? d.data().image : null;
                renderReceipt();
            }).catch(() => { if (modal) { modal.receiptLoaded = true; renderReceipt(); } });
        }
    }
    function newItem(kind) {
        const id = { prep: 'p_', transport: 't_', activity: 'a_' }[kind] + Date.now().toString(36);
        if (kind === 'prep') return { id, kind, group: 'Outros', title: '', status: 'falta', notes: '', deadline: '' };
        if (kind === 'transport') return { id, kind, date: '', time: '', arrival: '', mode: 'trem', from: '', to: '', status: 'falta', notes: '', group: 'todos', price: '', deadline: '' };
        return { id, kind: 'activity', city: cityTab, title: '', status: 'falta', date: '', period: '', price: '', notes: '', lat: null, lng: null, url: '', deadline: '' };
    }
    function field(label, html, wide) { return '<label class="jp-field' + (wide ? ' wide' : '') + '"><span>' + label + '</span>' + html + '</label>'; }
    function input(name, val, attrs) { return '<input name="' + name + '" value="' + esc(val == null ? '' : val) + '" ' + (attrs || '') + '>'; }
    function renderModal() {
        const it = modal.item;
        const k = it.kind;
        const labels = k === 'prep' ? STATUS_LABEL_PREP : STATUS_LABEL;
        const groups = [...new Set(all('prep').map(p => p.group))];
        let f = '';
        if (k === 'transport') {
            f += field('Data', input('date', it.date, 'type="date" min="2027-01-10" max="2027-02-10"')) +
                field('Saída', input('time', it.time, 'type="time"')) +
                field('Chegada', input('arrival', it.arrival, 'placeholder="ex.: 19:45"')) +
                field('Meio de transporte', '<select name="mode">' + Object.keys(MODES).map(m => '<option value="' + m + '"' + (it.mode === m ? ' selected' : '') + '>' + MODES[m].icon + ' ' + MODES[m].label + '</option>').join('') + '</select>') +
                field('De', input('from', it.from), true) + field('Para', input('to', it.to), true) +
                field('Quem', '<select name="group"><option value="todos">Grupo todo</option><option value="portugal"' + (it.group === 'portugal' ? ' selected' : '') + '>Bode & Giu (Porto)</option></select>');
        } else {
            f += field(k === 'prep' ? 'Item' : 'Desejo / atividade', input('title', it.title, 'placeholder="Nome"'), true);
            if (k === 'prep') {
                f += field('Grupo', input('group', it.group, 'list="jp-groups"') + '<datalist id="jp-groups">' + groups.map(g => '<option value="' + esc(g) + '">').join('') + '</datalist>');
            } else {
                f += field('Cidade', '<select name="city">' + SEED.cities.map(c => '<option value="' + c.key + '"' + (it.city === c.key ? ' selected' : '') + '>' + esc(c.name) + '</option>').join('') + '</select>') +
                    field('Dia', '<select name="date"><option value="">Sem dia</option>' + SEED.days.filter(d => d.city).map(d => '<option value="' + d.date + '"' + (it.date === d.date ? ' selected' : '') + '>' + fmtDay(d.date) + ' · ' + esc(d.label) + '</option>').join('') + '</select>') +
                    field('Período', '<select name="period"><option value="">—</option>' + Object.keys(PERIODS).map(p => '<option value="' + p + '"' + (it.period === p ? ' selected' : '') + '>' + PERIODS[p] + '</option>').join('') + '</select>') +
                    field('Local (link do Maps ou site)', input('url', it.url, 'placeholder="https://…"'), true) +
                    field('Coordenadas (opcional)', input('coords', it.lat != null ? it.lat + ', ' + it.lng : '', 'placeholder="35.6586, 139.7454"'));
            }
        }
        if (k !== 'prep') f += field('Valor', input('price', it.price, 'placeholder="ex.: ¥3.800 / pessoa"'));
        f += field('Prazo para resolver', input('deadline', it.deadline, 'type="date"'));

        const title = modal.isNew ? 'Novo item' : (k === 'transport' ? (it.from + ' → ' + it.to) : it.title);
        modalEl.innerHTML =
            '<div class="jp-modal" role="dialog" aria-modal="true">' +
                '<header><h2>' + esc(title || 'Novo item') + '</h2><button class="jp-close" data-act="modal-close" aria-label="Fechar">&times;</button></header>' +
                '<div class="jp-status-pick">' + STATUS.map(s =>
                    '<button type="button" class="jp-status-opt jp-st-' + s + (it.status === s ? ' active' : '') + '" data-act="pick-status" data-status="' + s + '">' + labels[s] + '</button>').join('') + '</div>' +
                '<form class="jp-form" onsubmit="return false">' + f +
                    field('Descrição / como está o processo', '<textarea name="notes" rows="5" placeholder="Ex.: comprado no site X, voucher no e-mail da Pams, falta imprimir…">' + esc(it.notes) + '</textarea>', true) +
                '</form>' +
                (it.notes && /https?:\/\//.test(it.notes) ? '<p class="jp-links">' + linkify(it.notes.match(/https?:\/\/[^\s]+/g).join('\n')) + '</p>' : '') +
                (it.url ? '<p class="jp-links"><a href="' + esc(it.url) + '" target="_blank" rel="noopener">Abrir link do local ↗</a></p>' : '') +
                '<section class="jp-receipt"><h3>Comprovante</h3><div id="jp-receipt-body"></div></section>' +
                '<footer>' +
                    (modal.isNew ? '' : '<button class="jp-btn danger" data-act="delete">Excluir</button>') +
                    '<span></span><button class="jp-btn" data-act="modal-close">Cancelar</button>' +
                    '<button class="jp-btn primary" data-act="save">Salvar</button>' +
                '</footer>' +
            '</div>';
        renderReceipt();
    }
    function renderReceipt() {
        const el = modalEl && modalEl.querySelector('#jp-receipt-body');
        if (!el) return;
        const img = modal.receipt !== undefined ? modal.receipt : modal.loadedImage;
        if (!modal.receiptLoaded) { el.innerHTML = '<p class="jp-muted">Carregando comprovante…</p>'; return; }
        el.innerHTML = (img ? '<a href="#" data-act="zoom"><img class="jp-receipt-img" src="' + img + '" alt="Comprovante"></a>' : '<p class="jp-muted">Nenhuma imagem. Pode ser print do e-mail, voucher, QR code…</p>') +
            '<div class="jp-receipt-actions">' +
                '<label class="jp-btn">' + (img ? 'Trocar imagem' : '📎 Anexar imagem') + '<input type="file" accept="image/*" data-act="receipt-file" hidden></label>' +
                (img ? '<button class="jp-btn" data-act="receipt-remove">Remover</button>' : '') +
            '</div>';
    }
    function readForm() {
        const it = modal.item;
        const fd = new FormData(modalEl.querySelector('.jp-form'));
        fd.forEach((v, key) => {
            if (key === 'coords') {
                const m = String(v).match(/(-?\d+(?:\.\d+)?)\s*[,; ]\s*(-?\d+(?:\.\d+)?)/);
                it.lat = m ? parseFloat(m[1]) : null;
                it.lng = m ? parseFloat(m[2]) : null;
            } else {
                it[key] = String(v).trim();
            }
        });
        // Coordenadas a partir de link do Google Maps (…@35.6,139.7… ou ?q=35.6,139.7)
        if (it.kind === 'activity' && it.lat == null && it.url) {
            const m = it.url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || it.url.match(/[?&](?:q|query|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/);
            if (m) { it.lat = parseFloat(m[1]); it.lng = parseFloat(m[2]); }
        }
        return it;
    }
    async function saveModal() {
        const it = readForm();
        if (it.kind === 'transport' ? !(it.from && it.to) : !it.title) { toast(it.kind === 'transport' ? 'Preencha De e Para' : 'Dê um nome ao item'); return; }
        const btn = modalEl.querySelector('[data-act="save"]');
        btn.disabled = true; btn.textContent = 'Salvando…';
        try {
            if (modal.receipt !== undefined) {
                if (modal.receipt) await db.collection(COL_RECEIPTS).doc(it.id).set({ image: modal.receipt, updatedAt: Date.now() });
                else await db.collection(COL_RECEIPTS).doc(it.id).delete();
                it.hasReceipt = !!modal.receipt;
            }
            await saveItem(it);
            closeModal();
            toast('Salvo');
        } catch (e) {
            btn.disabled = false; btn.textContent = 'Salvar';
            toast('Erro: ' + e.message);
        }
    }
    async function deleteModal() {
        const it = modal.item;
        if (!confirm('Excluir "' + (it.title || it.from + ' → ' + it.to) + '"?')) return;
        delete items[it.id];
        closeModal();
        render();
        try {
            await db.collection(COL).doc(it.id).delete();
            if (it.hasReceipt) await db.collection(COL_RECEIPTS).doc(it.id).delete();
        } catch (e) { toast('Erro ao excluir: ' + e.message); }
    }
    function closeModal() {
        if (modalEl) modalEl.remove();
        modalEl = null;
        modal = null;
    }

    // Comprime para caber com folga no limite de 1 MB do documento do Firestore
    function compressReceipt(file) {
        return new Promise((resolve, reject) => {
            const url = URL.createObjectURL(file);
            const img = new Image();
            img.onload = () => {
                URL.revokeObjectURL(url);
                let max = 1600, q = 0.75, out = '';
                for (let i = 0; i < 6; i++) {
                    const s = Math.min(1, max / Math.max(img.width, img.height));
                    const c = document.createElement('canvas');
                    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
                    const ctx = c.getContext('2d');
                    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, c.width, c.height);
                    ctx.drawImage(img, 0, 0, c.width, c.height);
                    out = c.toDataURL('image/jpeg', q);
                    if (out.length < 750000) break;
                    max = Math.round(max * 0.8); q = Math.max(0.5, q - 0.07);
                }
                resolve(out);
            };
            img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Imagem inválida')); };
            img.src = url;
        });
    }

    // ===== EVENTOS =====
    function cycle(id) {
        const it = items[id];
        if (!it) return;
        const next = Object.assign({}, it, { status: STATUS[(STATUS.indexOf(it.status) + 1) % STATUS.length] });
        saveItem(next);
    }
    function onClick(e) {
        const el = e.target.closest('[data-act]');
        if (!el || !overlay.contains(el)) return;
        const act = el.dataset.act;
        if (act === 'noop') { e.stopPropagation(); return; }
        if (el.tagName === 'SELECT' || el.tagName === 'INPUT') { e.stopPropagation(); return; }
        switch (act) {
            case 'close': closeOverlay(); break;
            case 'tab':
                tab = el.dataset.tab;
                try { localStorage.setItem('jp27-tab', tab); } catch (err) { /* */ }
                render();
                overlay.scrollTop = 0;
                break;
            case 'city':
                cityTab = el.dataset.city;
                try { localStorage.setItem('jp27-city', cityTab); } catch (err) { /* */ }
                render();
                break;
            case 'filter': wishFilter = el.dataset.filter; render(); break;
            case 'cycle': e.stopPropagation(); cycle(el.dataset.id); break;
            case 'unassign': {
                e.stopPropagation();
                const it = items[el.dataset.id];
                if (it) saveItem(Object.assign({}, it, { date: '' }));
                break;
            }
            case 'open': openModal(el.dataset.id); break;
            case 'new': openModal(null, el.dataset.kind); break;
            case 'modal-close': closeModal(); break;
            case 'pick-status':
                readForm();
                modal.item.status = el.dataset.status;
                modalEl.querySelectorAll('.jp-status-opt').forEach(b => b.classList.toggle('active', b === el));
                break;
            case 'save': saveModal(); break;
            case 'delete': deleteModal(); break;
            case 'receipt-remove': modal.receipt = null; renderReceipt(); break;
            case 'zoom': {
                e.preventDefault();
                const w = window.open();
                if (w) w.document.write('<title>Comprovante</title><body style="margin:0;background:#111"><img src="' + el.querySelector('img').src + '" style="max-width:100%;display:block;margin:auto">');
                break;
            }
        }
    }
    async function onChange(e) {
        const el = e.target;
        const act = el.dataset.act;
        if (act === 'toggle-pt') {
            showPortugal = el.checked;
            try { localStorage.setItem('jp27-pt', showPortugal ? '1' : '0'); } catch (err) { /* */ }
            render();
        } else if (act === 'assign' && el.value) {
            const it = items[el.value];
            if (it) saveItem(Object.assign({}, it, { date: el.dataset.date }));
        } else if (act === 'set-date' || act === 'set-period') {
            const it = items[el.dataset.id];
            if (it) saveItem(Object.assign({}, it, act === 'set-date' ? { date: el.value } : { period: el.value }));
        } else if (act === 'receipt-file' && el.files && el.files[0]) {
            try {
                readForm();
                modal.receipt = await compressReceipt(el.files[0]);
                modal.receiptLoaded = true;
                renderReceipt();
            } catch (err) { toast(err.message); }
        }
    }
    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape' || !overlay || !overlay.classList.contains('open')) return;
        if (modalEl) closeModal(); else closeOverlay();
    });

    // ===== ENTRADAS =====
    function wire() {
        const btn = document.getElementById('japan-trip-btn');
        if (btn) btn.addEventListener('click', () => {
            const st = document.getElementById('settings-toggle');
            const sb = document.getElementById('settings-sidebar');
            if (st) st.classList.remove('open');
            if (sb) sb.classList.remove('open');
            openOverlay();
        });
        const nav = document.getElementById('tablet-nav-japan');
        if (nav) nav.addEventListener('click', openOverlay);
        if (location.hash === '#japao') openOverlay();
        window.addEventListener('hashchange', () => { if (location.hash === '#japao') openOverlay(); });
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
    else wire();

    window.openJapanTrip = openOverlay;
    window.closeJapanTrip = closeOverlay;
})();
