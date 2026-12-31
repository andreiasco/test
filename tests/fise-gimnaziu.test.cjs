const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');
const escapeHTML = value => String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

function loadFiseContext(extra = {}) {
    const ctx = vm.createContext({
        URL,
        escapeHTML,
        console: { error() {}, warn() {}, log() {} },
        ...extra
    });
    for (const file of [
        'js/layout/education-config.js',
        'js/layout/catalog-pages.js',
        'js/layout/education-pages.js',
        'js/layout/admin-panel/shell.js',
        'js/layout/admin-panel/fise-gimnaziu-editor.js',
        'js/site/fise-gimnaziu.js',
        'js/admin/fise-gimnaziu-admin.js'
    ]) {
        vm.runInContext(read(file), ctx, { filename: file });
    }
    return ctx;
}

test('student and teacher hubs expose new gymnasium sheet pages with separate visibility and valid routes', () => {
    const ctx = loadFiseContext();
    const studentHub = vm.runInContext('ALMA_STUDENT_CATEGORIES', ctx);
    const teacherHub = vm.runInContext('ALMA_TEACHER_CATEGORIES', ctx);
    const pagesHtml = vm.runInContext('EDUCATION_PAGES_HTML', ctx);
    const adminNav = vm.runInContext('ADMIN_LIBRARY_NAV', ctx);
    const config = vm.runInContext('FISE_GIMNAZIU_CONFIG', ctx);

    assert.ok(studentHub.includes('#fise-teorie-exercitii'));
    assert.ok(teacherHub.includes('#fise-teorie-exercitii-bareme'));
    assert.ok(pagesHtml.includes('id="pagina-fise-teorie-exercitii"'));
    assert.ok(pagesHtml.includes('id="pagina-fise-teorie-exercitii-bareme"'));

    // Student page filter only offers teorie + exercitii (no barem option).
    const studentSection = pagesHtml.split('id="pagina-fise-teorie-exercitii"')[1].split('id="pagina-fise-teorie-exercitii-bareme"')[0];
    assert.ok(studentSection.includes('value="teorie"'));
    assert.ok(studentSection.includes('value="exercitii"'));
    assert.ok(!studentSection.includes('value="barem"'));

    // Teacher page filter offers teorie, exercitii, and barem.
    const teacherSection = pagesHtml.split('id="pagina-fise-teorie-exercitii-bareme"')[1].split('id="pagina-informatii-adeverinte"')[0];
    assert.ok(teacherSection.includes('value="teorie"'));
    assert.ok(teacherSection.includes('value="exercitii"'));
    assert.ok(teacherSection.includes('value="barem"'));

    // Admin panel exposes shared manager under both Elevi and Profesori libraries.
    assert.ok(adminNav.elevi.some(item => item.page === 'fise-gimnaziu'));
    assert.ok(adminNav.profesori.some(item => item.page === 'fise-gimnaziu'));

    // Routing activates exact page and highlights parent nav link.
    let activePage = null;
    const highlighted = new Set();
    const pages = [
        'pagina-elevi',
        'pagina-profesori',
        'pagina-fise-teorie-exercitii',
        'pagina-fise-teorie-exercitii-bareme'
    ].map(id => ({ id, classList: { toggle(_, on) { if (on) activePage = id; } } }));
    const navLinks = ['#elevi', '#profesori'].map(hash => ({
        hash,
        setAttribute(name) { if (name === 'aria-current') highlighted.add(hash); },
        removeAttribute(name) { if (name === 'aria-current') highlighted.delete(hash); }
    }));
    ctx.document = {
        querySelectorAll: selector => selector === '.pagina' ? pages : selector === '.nav-links a' ? navLinks : [],
        getElementById: () => null
    };
    ctx.window = { location: { hash: '' }, scrollTo() {}, requestAnimationFrame: fn => fn() };
    vm.runInContext(read('js/init.js').split('window.addEventListener("hashchange"')[0], ctx);

    ctx.afiseazaPagina('#fise-teorie-exercitii');
    assert.equal(activePage, 'pagina-fise-teorie-exercitii');
    assert.ok(highlighted.has('#elevi') && !highlighted.has('#profesori'));

    ctx.afiseazaPagina('#fise-teorie-exercitii-bareme');
    assert.equal(activePage, 'pagina-fise-teorie-exercitii-bareme');
    assert.ok(highlighted.has('#profesori') && !highlighted.has('#elevi'));

    assert.equal(config.table, 'fise_gimnaziu');
    assert.equal(config.bucket, 'FiseGimnaziu');
});

test('student view queries and renders only teorie and exercitii, strictly hiding barem rows', async () => {
    const inCalls = [];
    const listEls = {
        elevi: { innerHTML: '' },
        profesori: { innerHTML: '' }
    };
    const countEls = { elevi: { textContent: '' }, profesori: { textContent: '' } };
    const moreEls = { elevi: { innerHTML: '' }, profesori: { innerHTML: '' } };

    const sampleRows = [
        { id: '1', title: 'Lecția 1 — Textul literar', grade: '5', sheet_type: 'teorie', lesson_number: 1, sort_order: 1, file_path: 'teorie/11111111-1111-4111-8111-111111111111.pdf', file_name: 'Lectia_01_Teorie.pdf', published: true },
        { id: '2', title: 'Lecția 1 — Exerciții', grade: '5', sheet_type: 'exercitii', lesson_number: 1, sort_order: 1, file_path: 'exercitii/22222222-2222-4222-8222-222222222222.pdf', file_name: 'Lectia_01_Exercitii.pdf', published: true },
        { id: '3', title: 'Lecția 1 — Barem secret', grade: '5', sheet_type: 'barem', lesson_number: 1, sort_order: 1, file_path: 'barem/33333333-3333-4333-8333-333333333333.pdf', file_name: 'Lectia_01_Barem.pdf', published: true }
    ];

    const supabaseClient = {
        from(table) {
            assert.equal(table, 'fise_gimnaziu');
            return {
                select() { return this; },
                eq() { return this; },
                in(col, vals) { inCalls.push({ col, vals }); return this; },
                order() { return this; },
                async range() {
                    // Return all rows intentionally to verify defense-in-depth client filtering as well.
                    return { data: sampleRows, error: null };
                }
            };
        }
    };

    const ctx = loadFiseContext({
        supabaseClient,
        document: {
            querySelector(sel) {
                const listMatch = sel.match(/data-fise-list="(\w+)"/);
                if (listMatch) return listEls[listMatch[1]];
                const countMatch = sel.match(/data-fise-count="(\w+)"/);
                if (countMatch) return countEls[countMatch[1]];
                const moreMatch = sel.match(/data-fise-more="(\w+)"/);
                if (moreMatch) return moreEls[moreMatch[1]];
                return null;
            }
        }
    });

    const pages = vm.runInContext('FISE_GIMNAZIU_CONFIG.pages', ctx);
    await ctx.incarcaFiseGimnaziu(pages[0]); // elevi
    assert.equal(inCalls.length, 1);
    assert.equal(inCalls[0].col, 'sheet_type');
    assert.deepEqual(Array.from(inCalls[0].vals), ['teorie', 'exercitii']);
    assert.ok(listEls.elevi.innerHTML.includes('Lecția 1 — Textul literar'));
    assert.ok(listEls.elevi.innerHTML.includes('Lecția 1 — Exerciții'));
    assert.ok(listEls.elevi.innerHTML.includes('>Deschide PDF</button>'));
    assert.ok(!listEls.elevi.innerHTML.includes('Lectia_01_Teorie.pdf'));
    assert.ok(!listEls.elevi.innerHTML.includes('Lectia_01_Exercitii.pdf'));
    assert.ok(!listEls.elevi.innerHTML.includes('Barem secret'));
    assert.equal(countEls.elevi.textContent, '2 fișe afișate');

    await ctx.incarcaFiseGimnaziu(pages[1]); // profesori
    assert.ok(listEls.profesori.innerHTML.includes('Lecția 1 — Textul literar'));
    assert.ok(listEls.profesori.innerHTML.includes('Lecția 1 — Exerciții'));
    assert.ok(listEls.profesori.innerHTML.includes('Barem secret'));
    assert.ok(!listEls.profesori.innerHTML.includes('Lectia_01_Teorie.pdf'));
    assert.equal(countEls.profesori.textContent, '3 fișe afișate');
});

test('card rendering escapes XSS payloads and blocks unsafe javascript: links', () => {
    const ctx = loadFiseContext();
    const html = ctx.fiseGimnaziuCard({
        id: 'x1',
        title: '<script>alert(1)</script>',
        description: '<img src=x onerror=alert(2)>',
        body: '<b>Text</b>',
        grade: '6',
        sheet_type: 'teorie',
        lesson_number: 2,
        external_url: 'javascript:alert(3)',
        file_path: 'teorie/11111111-1111-4111-8111-111111111111.pdf',
        file_name: '"bad".pdf'
    });
    assert.ok(html.includes('&lt;script&gt;'));
    assert.ok(html.includes('&lt;img src=x'));
    assert.ok(!html.includes('javascript:'));
    assert.ok(html.includes('Clasa a VI-a'));
    assert.ok(html.includes('Lecția 2'));
    assert.ok(html.includes('Fișă de teorie'));
});

test('signed-out visitor cannot request a signed Storage URL for a sheet', async () => {
    let loginPrompts = 0;
    let signedCalls = 0;
    const ctx = loadFiseContext({
        afiseazaLogin() { loginPrompts++; },
        supabaseClient: {
            auth: { getSession: async () => ({ data: { session: null }, error: null }) },
            storage: { from: () => ({ createSignedUrl: async () => { signedCalls++; return {}; } }) }
        }
    });
    vm.runInContext("fiseGimnaziuPublished.set('elevi', [{ id: '1', sheet_type: 'teorie', file_path: 'teorie/a.pdf', file_name: 'a.pdf' }])", ctx);
    const button = { disabled: false, closest: () => ({ querySelector: () => ({ textContent: '' }) }) };
    await ctx.deschideFisaGimnaziu('elevi', '1', button);
    assert.equal(loginPrompts, 1);
    assert.equal(signedCalls, 0);
    assert.equal(button.disabled, false);
});

function fakeAdminForm(values = {}, files = []) {
    const names = ['id', 'sheet_type', 'grade', 'title', 'lesson_number', 'description', 'body', 'external_url', 'sort_order', 'published', 'remove_file', 'file'];
    const controls = Object.fromEntries(names.map(name => [
        name,
        {
            value: values[name] ?? '',
            checked: Boolean(values[name + '_checked']),
            disabled: false,
            files: name === 'file' ? files : []
        }
    ]));
    const elements = Object.values(controls);
    elements.namedItem = name => controls[name];
    return {
        controls,
        elements,
        reset() {},
        querySelector: () => ({ textContent: '' })
    };
}

function adminSaveContext(role, failDb) {
    const form = fakeAdminForm(
        { id: 'row-1', sheet_type: 'barem', grade: '7', title: 'Lecția 1 — Barem', lesson_number: '1', sort_order: '1', body: '' },
        [{ name: 'Lectia_01_Barem.pdf', size: 2048 }]
    );
    const status = { textContent: '', className: '' };
    const uploads = [];
    const removes = [];
    const writes = [];
    const query = {
        update(payload) { writes.push(payload); return this; },
        insert(payload) { writes.push(payload); return this; },
        eq() { return this; },
        select() { return this; },
        async single() { return failDb ? { error: { message: 'DB failure' } } : { data: { id: 'row-1' }, error: null }; }
    };
    const ctx = loadFiseContext({
        document: {
            querySelector: sel => sel.includes('data-fise-admin-form') ? form : status
        },
        crypto: { randomUUID: () => '11111111-1111-4111-8111-111111111111' },
        obtineRolUtilizator: async () => role,
        supabaseClient: {
            auth: { getSession: async () => ({ data: { session: { user: { id: 'u1' } } }, error: null }) },
            from: () => query,
            storage: {
                from: () => ({
                    async upload(path) { uploads.push(path); return { error: null }; },
                    async remove(paths) { removes.push(...paths); return { error: null }; }
                })
            }
        }
    });
    vm.runInContext("fiseGimnaziuAdminRows = [{ id: 'row-1', sheet_type: 'barem', file_path: 'barem/original.pdf', file_name: 'original.pdf' }]", ctx);
    ctx.incarcaFiseGimnaziuAdmin = async () => {};
    ctx.reimprospateazaPaginiPubliceFise = async () => {};
    return { ctx, form, status, uploads, removes, writes };
}

test('non-admin (elev or profesor) is strictly blocked from uploading or saving gymnasium sheets', async () => {
    for (const role of ['elev', 'profesor', null]) {
        const { ctx, uploads, writes, status } = adminSaveContext(role, false);
        await ctx.salveazaFisaGimnaziu({ preventDefault() {} });
        assert.equal(uploads.length, 0, `role ${role} should not upload`);
        assert.equal(writes.length, 0, `role ${role} should not write DB`);
        assert.match(status.textContent, /administrator/);
    }
});

test('failed DB save cleans up only the new uploaded file and keeps the previous file untouched', async () => {
    const { ctx, form, uploads, removes, writes, status } = adminSaveContext('admin', true);
    await ctx.salveazaFisaGimnaziu({ preventDefault() {} });
    assert.equal(uploads.length, 1);
    assert.equal(writes.length, 1);
    assert.deepEqual(removes, uploads);
    assert.ok(!removes.includes('barem/original.pdf'));
    assert.ok(form.elements.every(c => !c.disabled));
    assert.match(status.textContent, /DB failure/);
});

test('batch upload parses Lectia and Cuprins filenames cleanly and blocks non-admins', async () => {
    const ctx = loadFiseContext();
    const lectia = ctx.parseazaMetadateFisaDinNumeFisier('Lectia_01_Teorie_Textul_literar_Trasaturi_ale_textului_literar.pdf');
    assert.equal(lectia.lesson_number, 1);
    assert.equal(lectia.sort_order, 1);
    assert.equal(lectia.title, 'Lecția 1 — Textul literar Trasaturi ale textului literar');

    const barem = ctx.parseazaMetadateFisaDinNumeFisier('Lectia_12_Barem_Substantivul.pdf');
    assert.equal(barem.lesson_number, 12);
    assert.equal(barem.title, 'Lecția 12 — Substantivul');

    const cuprins = ctx.parseazaMetadateFisaDinNumeFisier('00_Cuprins_Fise_Clasa_a_V-a.pdf');
    assert.equal(cuprins.lesson_number, 0);
    assert.equal(cuprins.sort_order, 0);
    assert.match(cuprins.title, /^Cuprins/);

    // Non-admin blocked on batch upload too
    const batchControls = {
        sheet_type: { value: 'teorie', disabled: false },
        grade: { value: '5', disabled: false },
        published: { checked: true, disabled: false },
        files: { files: [{ name: 'Lectia_01_Teorie_Test.pdf', size: 1024 }], value: '', disabled: false }
    };
    const batchElements = Object.values(batchControls);
    batchElements.namedItem = name => batchControls[name];
    const batchForm = { elements: batchElements };
    const batchStatus = { textContent: '', className: '' };
    let batchUploads = 0;
    const blockedCtx = loadFiseContext({
        document: {
            querySelector: sel => sel.includes('data-fise-batch-form') ? batchForm : batchStatus
        },
        obtineRolUtilizator: async () => 'profesor',
        supabaseClient: {
            auth: { getSession: async () => ({ data: { session: { user: { id: 'p1' } } }, error: null }) },
            storage: { from: () => ({ upload: async () => { batchUploads++; return { error: null }; } }) }
        }
    });
    await blockedCtx.incarcaBatchFiseGimnaziu({ preventDefault() {} });
    assert.equal(batchUploads, 0);
    assert.match(batchStatus.textContent, /administrator/);

    // Admin batch upload skips already-existing (grade, sheet_type, file_name) entries
    let dedupUploads = 0;
    const dedupStatus = { textContent: '', className: '' };
    const dedupControls = {
        sheet_type: { value: 'teorie', disabled: false },
        grade: { value: '5', disabled: false },
        published: { checked: true, disabled: false },
        files: { files: [{ name: 'Lectia_01_Teorie_Test.pdf', size: 1024 }], value: 'x', disabled: false }
    };
    const dedupElements = Object.values(dedupControls);
    dedupElements.namedItem = name => dedupControls[name];
    const dedupCtx = loadFiseContext({
        document: {
            querySelector: sel => sel.includes('data-fise-batch-form') ? { elements: dedupElements } : dedupStatus
        },
        obtineRolUtilizator: async () => 'admin',
        supabaseClient: {
            auth: { getSession: async () => ({ data: { session: { user: { id: 'a1' } } }, error: null }) },
            storage: { from: () => ({ upload: async () => { dedupUploads++; return { error: null }; } }) }
        }
    });
    vm.runInContext("fiseGimnaziuAdminRows = [{ id: 'r1', grade: '5', sheet_type: 'teorie', file_name: 'Lectia_01_Teorie_Test.pdf' }]", dedupCtx);
    await dedupCtx.incarcaBatchFiseGimnaziu({ preventDefault() {} });
    assert.equal(dedupUploads, 0);
    assert.match(dedupStatus.textContent, /există deja/);
});

