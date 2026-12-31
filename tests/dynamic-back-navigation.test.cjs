const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');

function makeClassList(initial = []) {
    const set = new Set(initial);
    return {
        add: (...cls) => cls.forEach(c => set.add(c)),
        remove: (...cls) => cls.forEach(c => set.delete(c)),
        toggle: (c, force) => {
            if (force === undefined) {
                if (set.has(c)) { set.delete(c); return false; }
                set.add(c); return true;
            }
            if (force) set.add(c); else set.delete(c);
            return Boolean(force);
        },
        contains: c => set.has(c)
    };
}

function createHarness() {
    const defaultBacks = {
        'pagina-elevi': ['#acasa', '← Acasă'],
        'pagina-profesori': ['#acasa', '← Acasă'],
        'pagina-harta': ['#acasa', '← Acasă'],
        'pagina-literatura': ['#elevi', '← Biblioteca elevului'],
        'pagina-carti': ['#elevi', '← Biblioteca elevului'],
        'pagina-limba': ['#elevi', '← Biblioteca elevului'],
        'pagina-quiz': ['#elevi', '← Biblioteca elevului'],
        'pagina-revista': ['#profesori', '← Biblioteca profesorului'],
        'pagina-scoala-altfel': ['#acasa', '← Acasă'],
        'pagina-contact': ['#acasa', '← Acasă'],
        'pagina-abonamente': ['#acasa', '← Acasă'],
        'pagina-acasa': null
    };

    const pages = new Map();
    const backLinks = new Map();
    for (const [id, back] of Object.entries(defaultBacks)) {
        const backEl = back ? {
            href: back[0],
            textContent: back[1],
            dataset: {},
            getAttribute(name) { return name === 'href' ? this.href : null; },
            setAttribute(name, val) { if (name === 'href') this.href = val; }
        } : null;
        if (backEl) backLinks.set(id, backEl);
        pages.set(id, {
            id,
            classList: makeClassList(id === 'pagina-acasa' ? ['pagina', 'activ'] : ['pagina']),
            querySelector(sel) { return sel === '.editorial-back' ? backEl : null; },
            querySelectorAll() { return []; }
        });
    }

    const autorPopupBack = { textContent: '', classList: makeClassList(['autor-popup-back', 'ascuns']) };
    const autorPopupModal = { classList: makeClassList(['autor-popup-modal', 'ascuns']) };
    const autorPopupContent = {
        innerHTML: '',
        querySelector() { return { id: '' }; },
        replaceChildren() { this.innerHTML = ''; }
    };
    const autorCard = {
        id: 'autor-7',
        innerHTML: '<h3 class="autor-nume">Mihai Eminescu</h3>',
        scrollIntoView() {}
    };
    const hartaPopup = { classList: makeClassList(['harta-popup', 'is-empty']) };
    const hartaPopupTitlu = { textContent: '' };
    const hartaPopupLista = { innerHTML: '' };
    const mapBtn = {
        id: 'RO-MO',
        dataset: { regiune: 'moldova' },
        classList: makeClassList(['map-region-btn']),
        setAttribute() {},
        addEventListener() {}
    };

    const hashListeners = [];
    const windowObj = {
        location: { hash: '#acasa' },
        scrollTo() {},
        requestAnimationFrame: fn => fn(),
        addEventListener(type, fn, opts) {
            if (type === 'hashchange') hashListeners.push({ fn, once: Boolean(opts?.once) });
        }
    };
    Object.defineProperty(windowObj.location, 'hash', {
        get() { return this._hash || '#acasa'; },
        set(val) {
            this._hash = val;
            const current = [...hashListeners];
            hashListeners.length = 0;
            for (const item of current) {
                if (!item.once) hashListeners.push(item);
                item.fn();
            }
        }
    });

    const elements = {
        autorPopupBack,
        autorPopupModal,
        autorPopupContent,
        'autor-7': autorCard,
        hartaPopup,
        hartaPopupTitlu,
        hartaPopupLista
    };

    const documentObj = {
        body: { style: {} },
        addEventListener() {},
        getElementById: id => elements[id] || pages.get(id) || null,
        querySelector: sel => {
            if (sel === '.pagina.activ') {
                return [...pages.values()].find(p => p.classList.contains('activ')) || null;
            }
            return null;
        },
        querySelectorAll: sel => {
            if (sel === '.pagina') return [...pages.values()];
            if (sel === '.map-region-btn') return [mapBtn];
            return [];
        }
    };

    const ctx = vm.createContext({
        window: windowObj,
        document: documentObj,
        console,
        escapeHTML: s => String(s),
        estePaginaAdmin: false
    });
    windowObj.document = documentObj;

    vm.runInContext(read('js/layout/education-config.js'), ctx);
    vm.runInContext(read('js/site/search-map.js'), ctx);
    vm.runInContext(read('js/init.js').split('window.addEventListener("hashchange"')[0], ctx);
    windowObj.addEventListener('hashchange', () => ctx.afiseazaPagina());
    ctx.afiseazaPagina('#acasa');

    return { ctx, windowObj, pages, backLinks, autorPopupBack, autorPopupModal, hartaPopup, hartaPopupTitlu, mapBtn };
}

test('opening an author from the map sets dynamic back to Harta literară in both modal and page, then clears when returning without loops', () => {
    const h = createHarness();
    h.ctx.initializeazaHarta([{ id: 7, nume: 'Mihai Eminescu', locul_nasterii: 'moldova' }]);

    h.windowObj.location.hash = '#harta';
    h.ctx.deschideHartaPopup('moldova', h.mapBtn);
    assert.equal(h.hartaPopup.classList.contains('is-empty'), false);

    // Click author from map
    h.ctx.navigheazaLaAutor(7, { fromMap: true, regionKey: 'moldova' });

    assert.equal(h.pages.get('pagina-literatura').classList.contains('activ'), true);
    assert.equal(h.backLinks.get('pagina-literatura').href, '#harta');
    assert.equal(h.backLinks.get('pagina-literatura').textContent, '← Harta literară');
    assert.equal(h.autorPopupModal.classList.contains('ascuns'), false);
    assert.equal(h.autorPopupBack.classList.contains('ascuns'), false);
    assert.equal(h.autorPopupBack.textContent, '← Harta literară');

    // Click modal back button to return to map
    h.ctx.intoarceDinAutorPopup();

    assert.equal(h.autorPopupModal.classList.contains('ascuns'), true);
    assert.equal(h.pages.get('pagina-harta').classList.contains('activ'), true);
    // Harta back button must remain ← Acasă (no circular loop!)
    assert.equal(h.backLinks.get('pagina-harta').href, '#acasa');
    assert.equal(h.backLinks.get('pagina-harta').textContent, '← Acasă');
    // Region is reselected on map
    assert.equal(h.hartaPopup.classList.contains('is-empty'), false);
    assert.equal(h.hartaPopupTitlu.textContent, 'Moldova');
});

test('opening an author directly from Elevi keeps ← Biblioteca elevului and never shows map back button in popup', () => {
    const h = createHarness();

    h.windowObj.location.hash = '#elevi';
    h.windowObj.seteazaOrigineNavigare({ fromPageId: 'pagina-elevi', hash: '#elevi', label: 'Biblioteca elevului' });
    h.windowObj.location.hash = '#literatura';

    assert.equal(h.backLinks.get('pagina-literatura').href, '#elevi');
    assert.equal(h.backLinks.get('pagina-literatura').textContent, '← Biblioteca elevului');

    h.ctx.deschideAutorPopup(null, h.ctx.document.getElementById('autor-7'));
    assert.equal(h.autorPopupModal.classList.contains('ascuns'), false);
    assert.equal(h.autorPopupBack.classList.contains('ascuns'), true);
});

test('shared pages adapt their back button dynamically based on origin hub (Profesori -> Limba, Scoala Altfel -> Jocuri, Contact -> Revista)', () => {
    const h = createHarness();

    // Profesori -> Limba română
    h.windowObj.location.hash = '#profesori';
    h.windowObj.seteazaOrigineNavigare({ fromPageId: 'pagina-profesori', hash: '#profesori', label: 'Biblioteca profesorului' });
    h.windowObj.location.hash = '#limba';
    assert.equal(h.backLinks.get('pagina-limba').href, '#profesori');
    assert.equal(h.backLinks.get('pagina-limba').textContent, '← Biblioteca profesorului');

    // Back to Profesori -> no loop, Profesori still points to Acasă
    h.windowObj.seteazaOrigineNavigare({ isBack: true });
    h.windowObj.location.hash = '#profesori';
    assert.equal(h.backLinks.get('pagina-profesori').href, '#acasa');
    assert.equal(h.backLinks.get('pagina-profesori').textContent, '← Acasă');

    // Now Elevi -> Limba română restores ← Biblioteca elevului
    h.windowObj.location.hash = '#elevi';
    h.windowObj.seteazaOrigineNavigare({ fromPageId: 'pagina-elevi', hash: '#elevi', label: 'Biblioteca elevului' });
    h.windowObj.location.hash = '#limba';
    assert.equal(h.backLinks.get('pagina-limba').href, '#elevi');
    assert.equal(h.backLinks.get('pagina-limba').textContent, '← Biblioteca elevului');

    // Școala Altfel -> Jocuri
    h.windowObj.location.hash = '#scoala-altfel';
    h.windowObj.seteazaOrigineNavigare({ fromPageId: 'pagina-scoala-altfel', hash: '#scoala-altfel', label: 'Școala Altfel' });
    h.windowObj.location.hash = '#jocuri';
    assert.equal(h.backLinks.get('pagina-quiz').href, '#scoala-altfel');
    assert.equal(h.backLinks.get('pagina-quiz').textContent, '← Școala Altfel');

    // Contribuții -> Reviste
    h.windowObj.location.hash = '#contact';
    h.windowObj.seteazaOrigineNavigare({ fromPageId: 'pagina-contact', hash: '#contact', label: 'Contribuții la revistă' });
    h.windowObj.location.hash = '#revista';
    assert.equal(h.backLinks.get('pagina-revista').href, '#contact');
    assert.equal(h.backLinks.get('pagina-revista').textContent, '← Contribuții la revistă');
});

test('searching for a book from Harta sets #pagina-carti back to Harta literară, while searching on Carti keeps default', async () => {
    const h = createHarness();
    h.windowObj.location.hash = '#harta';

    await h.ctx.deschideRezultatCautare('Operă', '7', '42');
    assert.equal(h.pages.get('pagina-carti').classList.contains('activ'), true);
    assert.equal(h.backLinks.get('pagina-carti').href, '#harta');
    assert.equal(h.backLinks.get('pagina-carti').textContent, '← Harta literară');

    // Clicking back returns to Harta and resets Carti
    h.windowObj.seteazaOrigineNavigare({ isBack: true });
    h.windowObj.location.hash = '#harta';
    assert.equal(h.backLinks.get('pagina-harta').href, '#acasa');

    // Going to Carti via Elevi then searching another book does NOT override to Carti itself
    h.windowObj.location.hash = '#elevi';
    h.windowObj.seteazaOrigineNavigare({ fromPageId: 'pagina-elevi', hash: '#elevi', label: 'Biblioteca elevului' });
    h.windowObj.location.hash = '#carti';
    await h.ctx.deschideRezultatCautare('Operă', '7', '99');
    assert.equal(h.backLinks.get('pagina-carti').href, '#elevi');
    assert.equal(h.backLinks.get('pagina-carti').textContent, '← Biblioteca elevului');
});

test('admin panel masthead includes a back link to the main site', () => {
    const ctx = vm.createContext({});
    for (const file of ['js/layout/education-config.js', 'js/layout/catalog-pages.js', 'js/layout/admin-panel/shell.js']) {
        vm.runInContext(read(file), ctx);
    }
    const html = vm.runInContext('ADMIN_PANEL_PREFIX_HTML', ctx);
    assert.match(html, /class="[^"]*editorial-back[^"]*"[^>]*href="index\.html#acasa"[^>]*>← Înapoi la site<\/a>/);
});

test('browser back closes open author modal, clears sub-anchor overrides, navbar reset clears stale overrides, and reciprocal search breaks loops', async () => {
    const h = createHarness();
    h.ctx.initializeazaHarta([{ id: 7, nume: 'Mihai Eminescu', locul_nasterii: 'moldova' }]);

    // 1. Open author from map, then simulate browser Back directly to #harta
    h.windowObj.location.hash = '#harta';
    h.ctx.deschideHartaPopup('moldova', h.mapBtn);
    h.ctx.navigheazaLaAutor(7, { fromMap: true, regionKey: 'moldova' });
    assert.equal(h.autorPopupModal.classList.contains('ascuns'), false);

    h.windowObj.location.hash = '#harta'; // Browser Back without clicking modal button
    assert.equal(h.autorPopupModal.classList.contains('ascuns'), true);
    assert.equal(h.backLinks.get('pagina-harta').href, '#acasa');

    // 2. Reciprocal search bounce: #literatura -> search Book (#carti) -> search Author (#literatura)
    h.windowObj.location.hash = '#elevi';
    h.windowObj.seteazaOrigineNavigare({ fromPageId: 'pagina-elevi', hash: '#elevi', label: 'Biblioteca elevului' });
    h.windowObj.location.hash = '#literatura';
    await h.ctx.deschideRezultatCautare('Operă', '7', '42');
    assert.equal(h.backLinks.get('pagina-carti').href, '#literatura');

    await h.ctx.deschideRezultatCautare('Autor', '7', '');
    assert.equal(h.backLinks.get('pagina-literatura').href, '#carti');

    // Backing from #literatura to #carti should NOT bounce back to #literatura (loop broken -> default #elevi!)
    h.windowObj.seteazaOrigineNavigare({ isBack: true });
    h.windowObj.location.hash = '#carti';
    assert.equal(h.backLinks.get('pagina-carti').href, '#elevi');

    // 3. Navbar reset clears stale overrides on other pages
    h.windowObj.location.hash = '#profesori';
    h.windowObj.seteazaOrigineNavigare({ fromPageId: 'pagina-profesori', hash: '#profesori', label: 'Biblioteca profesorului' });
    h.windowObj.location.hash = '#limba';
    assert.equal(h.backLinks.get('pagina-limba').href, '#profesori');

    h.windowObj.seteazaOrigineNavigare({ isReset: true, fromPageId: 'pagina-limba' });
    h.windowObj.location.hash = '#elevi';
    h.windowObj.location.hash = '#limba'; // direct revisit after navbar reset
    assert.equal(h.backLinks.get('pagina-limba').href, '#elevi');

    // 4. Browser back to sub-anchor (#despre-noi on pagina-acasa) clears override
    h.windowObj.location.hash = '#despre-noi';
    h.windowObj.seteazaOrigineNavigare({ fromPageId: 'pagina-acasa', hash: '#acasa', label: 'Acasă' });
    h.windowObj.location.hash = '#jocuri';
    assert.equal(h.backLinks.get('pagina-quiz').href, '#acasa');
    h.windowObj.location.hash = '#despre-noi';
    h.windowObj.location.hash = '#jocuri';
    assert.equal(h.backLinks.get('pagina-quiz').href, '#elevi');
});
