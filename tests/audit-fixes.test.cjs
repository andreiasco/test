const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

test('escapeHTML escapes quotes and preserves numeric 0; sanitizeazaUrlExtern blocks javascript: URLs', () => {
    const sandbox = {
        URL,
        document: {
            getElementById: () => null,
            querySelector: () => null,
            addEventListener() {}
        }
    };
    vm.runInContext(read('js/site/ui-helpers.js'), vm.createContext(sandbox));
    assert.equal(sandbox.escapeHTML(`" onclick="alert('x')`), '&quot; onclick=&quot;alert(&#39;x&#39;)');
    assert.equal(sandbox.escapeHTML(0), '0');
    assert.equal(sandbox.escapeHTML(null), '');
    assert.equal(sandbox.sanitizeazaUrlExtern('https://example.com/film?a=1'), 'https://example.com/film?a=1');
    assert.equal(sandbox.sanitizeazaUrlExtern('http://example.com/book'), 'http://example.com/book');
    assert.equal(sandbox.sanitizeazaUrlExtern('javascript:alert(1)'), '');
    assert.equal(sandbox.sanitizeazaUrlExtern('data:text/html,<script>alert(1)</script>'), '');
});

test('obtineCaleStorage strips access mode, bucket segment, and query string', () => {
    const sandbox = { console };
    vm.runInContext(read('js/site/storage.js'), vm.createContext(sandbox));
    assert.equal(
        sandbox.obtineCaleStorage('https://proj.supabase.co/storage/v1/object/public/Pdf/12/fisier%20test.pdf?token=abc'),
        '12/fisier test.pdf'
    );
    assert.equal(
        sandbox.obtineCaleStorage('https://proj.supabase.co/storage/v1/object/sign/Imagini/autor/poza.webp?token=xyz'),
        'autor/poza.webp'
    );
    assert.equal(
        sandbox.obtineCaleStorage('https://proj.supabase.co/storage/v1/object/authenticated/Pdf/limba/c1.pdf'),
        'limba/c1.pdf'
    );
    assert.equal(sandbox.obtineCaleStorage('https://proj.supabase.co/storage/v1/object/public/Pdf'), null);
    assert.equal(sandbox.obtineCaleStorage('not-a-storage-url'), null);
});

test('AIGenerators validates Romanian Hangman words with cedillas and rejects punctuation-only targets', () => {
    const sandbox = { window: {} };
    vm.runInContext(read('js/ai/generators.js'), vm.createContext(sandbox));
    const ok = sandbox.window.AIGenerators.validateQuestion(
        { text: 'Indiciu', explanation: 'Explicație', target: '  şcoală  ' },
        'castle_hangman'
    );
    assert.equal(ok.target, 'şcoală');
    assert.throws(
        () => sandbox.window.AIGenerators.validateQuestion(
            { text: 'Indiciu', explanation: 'Explicație', target: '---' },
            'castle_hangman'
        ),
        /invalid/i
    );
    assert.throws(
        () => sandbox.window.AIGenerators.validateQuestion(
            { text: 'Ordonează', explanation: 'Explicație', items: ['introducere', ' introducere '] },
            'castle_ordering'
        ),
        /invalide/i
    );
});

test('search-map maps tara-romaneasca to muntenia region', () => {
    const sandbox = {
        document: {
            addEventListener() {},
            getElementById: () => null,
            querySelectorAll: () => []
        }
    };
    vm.runInContext(read('js/site/search-map.js'), vm.createContext(sandbox));
    const munteniaRegions = sandbox.obtineRegiuniCompatibile('muntenia');
    assert.ok(munteniaRegions.includes('tara-romaneasca'));
});

test('ai-assistant keywordsFrom prioritizes student question over frontend boilerplate prefix', () => {
    const tsSource = read('supabase/functions/ai-assistant/index.ts');
    const normalizeMatch = tsSource.match(/function normalize[\s\S]*?\n\}/);
    const extractMatch = tsSource.match(/function extractSearchSegments[\s\S]*?\n\}/);
    const keywordsMatch = tsSource.match(/function keywordsFrom[\s\S]*?\n\}/);
    assert.ok(normalizeMatch && extractMatch && keywordsMatch);

    const jsCode = [normalizeMatch[0], extractMatch[0], keywordsMatch[0]]
        .join('\n')
        .replace(/:\s*string/g, '');
    const sandbox = {};
    vm.runInContext(jsCode, vm.createContext(sandbox));

    const wrapped = 'Clasa: 6. Răspunde în română, cu diacritice, potrivit clasei. Folosește materialele de studiu și spune explicit dacă informația nu poate fi verificată.\nÎntrebarea elevului: Cine a scris Luceafărul de Mihai Eminescu?';
    const keywords = sandbox.keywordsFrom(wrapped);
    assert.ok(keywords.includes('luceafarul'), `Expected luceafarul in ${JSON.stringify(keywords)}`);
    assert.ok(keywords.includes('eminescu'), `Expected eminescu in ${JSON.stringify(keywords)}`);
    assert.ok(!keywords.includes('diacritice'), `Boilerplate word leaked into ${JSON.stringify(keywords)}`);
});

test('Enter key on Register tab calls inregistreazaUtilizator instead of loginUtilizator', async () => {
    const listeners = {};
    const makeClassList = (initial = []) => {
        const set = new Set(initial);
        return {
            add: (...c) => c.forEach(x => set.add(x)),
            remove: (...c) => c.forEach(x => set.delete(x)),
            toggle: (c, f) => (f ? set.add(c) : set.delete(c)),
            contains: c => set.has(c)
        };
    };
    const makeEl = (id, { classes = [], value = '' } = {}) => ({
        id, value, textContent: '', style: {}, classList: makeClassList(classes), focus() {}
    });
    const els = new Map([
        ['loginModal', makeEl('loginModal', { classes: ['login-modal'] })],
        ['loginForm', makeEl('loginForm', { classes: ['ascuns'] })],
        ['registerForm', makeEl('registerForm')],
        ['loginEmail', makeEl('loginEmail', { value: '' })],
        ['loginPassword', makeEl('loginPassword', { value: '' })],
        ['registerEmail', makeEl('registerEmail', { value: 'elev@example.test' })],
        ['registerPassword', makeEl('registerPassword', { value: 'ParolaPuternica1' })],
        ['registerRole', makeEl('registerRole', { value: 'elev' })],
        ['registerCounty', makeEl('registerCounty', { value: 'Timiș' })],
        ['registerLocality', makeEl('registerLocality', { value: 'Timișoara' })],
        ['registerSchool', makeEl('registerSchool', { value: 'Școala Nr. 1' })],
        ['registerClass', makeEl('registerClass', { value: 'a VII-a B' })],
        ['registerSubject', makeEl('registerSubject', { value: '' })],
        ['loginMesaj', makeEl('loginMesaj')]
    ]);
    let signUpCalls = 0, signInCalls = 0;
    const storage = new Map();
    const sandbox = {
        URL, URLSearchParams, console,
        location: { href: 'https://andreiasco.github.io/test/', pathname: '/test/', search: '', hash: '', replace() {} },
        history: { replaceState() {} },
        localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)) },
        document: {
            visibilityState: 'hidden',
            getElementById: id => els.get(id) || null,
            addEventListener: (type, fn) => { (listeners[type] ||= []).push(fn); }
        },
        addEventListener: (type, fn) => { (listeners['win:' + type] ||= []).push(fn); },
        setInterval: () => 1,
        estePaginaAdmin: false,
        supabaseClient: {
            from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { role: 'elev' } }) }) }) }),
            auth: {
                signInWithPassword: async () => { signInCalls++; return { data: {}, error: null }; },
                signUp: async () => { signUpCalls++; return { data: { user: { id: 'u1' }, session: null }, error: null }; },
                onAuthStateChange: () => {}
            }
        }
    };
    sandbox.window = sandbox;
    const ctx = vm.createContext(sandbox);
    vm.runInContext(read('js/layout/login-modal.js'), ctx);
    vm.runInContext(read('js/core/auth.js'), ctx);

    for (const fn of listeners.keydown || []) {
        fn({ key: 'Enter', target: { tagName: 'INPUT' } });
    }
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(signUpCalls, 1);
    assert.equal(signInCalls, 0);

    // Hidden tab beforeunload should not refresh activity timestamp
    storage.set('romana_ultima_activitate', '1000');
    for (const fn of listeners['win:beforeunload'] || []) fn();
    assert.equal(storage.get('romana_ultima_activitate'), '1000');
});
