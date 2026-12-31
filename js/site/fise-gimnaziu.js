// Fișe de teorie, fișe de exerciții și bareme de corectare (clasele V–VIII) — citire din Supabase.
const fiseGimnaziuPublished = new Map();
const fiseGimnaziuLimits = new Map();
const FISE_ROMAN_GRADES = { '5': 'V', '6': 'VI', '7': 'VII', '8': 'VIII' };
const FISE_TYPE_ORDER = { teorie: 1, exercitii: 2, barem: 3 };

function fiseSafeUrl(value) {
    if (typeof educationSafeUrl === 'function') return educationSafeUrl(value);
    try {
        const url = new URL(value);
        return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch {
        return '';
    }
}

function fiseNormalizeText(value) {
    return String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

function fiseTypeMeta(typeKey) {
    return FISE_GIMNAZIU_CONFIG.types.find(item => item.key === typeKey) || { key: String(typeKey || ''), label: 'Fișă', plural: 'Fișe', audience: '' };
}

function fiseGradeLabel(grade) {
    if (!grade) return 'Toate clasele';
    const roman = FISE_ROMAN_GRADES[String(grade)];
    return roman ? `Clasa a ${roman}-a` : `Clasa a ${grade}-a`;
}

function fiseCompareRows(a, b) {
    const gradeA = a.grade ? Number(a.grade) : 99;
    const gradeB = b.grade ? Number(b.grade) : 99;
    if (gradeA !== gradeB) return gradeA - gradeB;
    const orderA = Number(a.sort_order) || 0;
    const orderB = Number(b.sort_order) || 0;
    if (orderA !== orderB) return orderA - orderB;
    const lessonA = a.lesson_number ?? 999999;
    const lessonB = b.lesson_number ?? 999999;
    if (lessonA !== lessonB) return lessonA - lessonB;
    const typeA = FISE_TYPE_ORDER[a.sheet_type] || 99;
    const typeB = FISE_TYPE_ORDER[b.sheet_type] || 99;
    if (typeA !== typeB) return typeA - typeB;
    return String(a.title || '').localeCompare(String(b.title || ''), 'ro', { numeric: true, sensitivity: 'base' });
}

function fiseGimnaziuCard(row) {
    const type = fiseTypeMeta(row.sheet_type);
    const url = fiseSafeUrl(row.external_url);
    const isPdf = /\.pdf$/i.test(row.file_name || '');
    const lessonText = row.lesson_number === 0
        ? 'Cuprins'
        : (row.lesson_number != null ? `Lecția ${escapeHTML(row.lesson_number)}` : '');
    const bodyHtml = row.body
        ? `<div class="education-content"><h3>Conținut / observații</h3><div class="education-text" data-preserve-text>${escapeHTML(row.body)}</div></div>`
        : '';
    return `<article class="alma-feature-panel education-card fise-card fise-card-${escapeHTML(type.key)}">
        <div class="fise-card-meta">
            ${row.grade ? `<span class="alma-eyebrow fise-card-grade">${escapeHTML(fiseGradeLabel(row.grade))}</span>` : '<span class="alma-eyebrow fise-card-grade">Toate clasele</span>'}
            ${lessonText ? `<span class="fise-lesson-tag">${lessonText}</span>` : ''}
            <span class="fise-badge fise-badge-${escapeHTML(type.key)}">${escapeHTML(type.label)}</span>
        </div>
        <h2>${escapeHTML(row.title)}</h2>
        ${row.description ? `<p>${escapeHTML(row.description)}</p>` : ''}
        ${bodyHtml}
        <div class="education-actions">
            ${row.file_path ? `<button type="button" class="opera-btn" data-fise-open="${escapeHTML(row.id)}" aria-label="${isPdf ? 'Deschide PDF' : 'Descarcă fișierul'}: ${escapeHTML(row.title)}">${isPdf ? 'Deschide PDF' : 'Descarcă fișierul'}</button>` : ''}
            ${url ? `<a class="opera-link" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer" aria-label="Deschide linkul (filă nouă): ${escapeHTML(row.title)}">Deschide linkul</a>` : ''}
        </div>
        <p class="education-file-status" role="status"></p>
    </article>`;
}

function filtreazaFiseGimnaziu(page, rows) {
    const controls = document.querySelector(`[data-fise-filters="${page.view}"]`);
    const grade = controls?.querySelector('[data-fise-grade]')?.value || '';
    const selectedType = controls?.querySelector('[data-fise-type]')?.value || '';
    const query = fiseNormalizeText(controls?.querySelector('[data-fise-search]')?.value || '').trim();
    return (rows || []).filter(row => {
        if (!page.allowedTypes.includes(row.sheet_type)) return false;
        if (grade && row.grade && String(row.grade) !== grade) return false;
        if (selectedType && row.sheet_type !== selectedType) return false;
        if (!query) return true;
        const type = fiseTypeMeta(row.sheet_type);
        const lesson = row.lesson_number === 0 ? 'cuprins' : (row.lesson_number != null ? `lectia ${row.lesson_number}` : '');
        const haystack = fiseNormalizeText(`${row.title} ${row.description || ''} ${row.file_name || ''} ${lesson} ${type.label}`);
        return haystack.includes(query);
    });
}

function randareFiseGimnaziu(page, resetLimit = true) {
    const list = document.querySelector(`[data-fise-list="${page.view}"]`);
    if (!list) return;
    const pageSize = FISE_GIMNAZIU_CONFIG.pageSize || 40;
    if (resetLimit || !fiseGimnaziuLimits.has(page.view)) {
        fiseGimnaziuLimits.set(page.view, pageSize);
    }
    const resources = (fiseGimnaziuPublished.get(page.view) || []).filter(row => page.allowedTypes.includes(row.sheet_type));
    const filtered = filtreazaFiseGimnaziu(page, resources);
    const limit = fiseGimnaziuLimits.get(page.view);
    const visible = filtered.slice(0, limit);

    list.innerHTML = visible.map(fiseGimnaziuCard).join('')
        || `<p class="alma-notice">${resources.length ? 'Nu există fișe pentru filtrele alese.' : 'Nu au fost publicate încă fișe în această secțiune.'}</p>`;

    const count = document.querySelector(`[data-fise-count="${page.view}"]`);
    if (count) {
        count.textContent = filtered.length === 1 ? '1 fișă afișată' : `${filtered.length} fișe afișate`;
    }

    const more = document.querySelector(`[data-fise-more="${page.view}"]`);
    if (more) {
        if (filtered.length > visible.length) {
            const remaining = filtered.length - visible.length;
            const nextStep = Math.min(pageSize, remaining);
            more.innerHTML = `<button type="button" class="opera-btn fise-load-more" data-fise-load-more="${page.view}">Afișează încă ${nextStep} fișe (${visible.length} din ${filtered.length})</button>`;
        } else {
            more.innerHTML = '';
        }
    }
}

async function citesteToateRandurileFise(buildQuery) {
    const batchSize = 1000;
    const all = [];
    for (let from = 0; ; from += batchSize) {
        const query = buildQuery();
        const response = typeof query.range === 'function'
            ? await query.range(from, from + batchSize - 1)
            : await query;
        if (response.error) throw response.error;
        const rows = response.data || [];
        all.push(...rows);
        if (typeof query.range !== 'function' || rows.length < batchSize) break;
    }
    return all;
}

async function incarcaFiseGimnaziu(page) {
    const list = document.querySelector(`[data-fise-list="${page.view}"]`);
    if (!list) return;
    try {
        const rows = await citesteToateRandurileFise(() => {
            let query = supabaseClient
                .from(FISE_GIMNAZIU_CONFIG.table)
                .select('*')
                .eq('published', true);
            if (page.allowedTypes.length < FISE_GIMNAZIU_CONFIG.types.length) {
                query = query.in('sheet_type', page.allowedTypes);
            }
            return query
                .order('sort_order', { ascending: true })
                .order('lesson_number', { ascending: true })
                .order('title', { ascending: true });
        });
        const safeRows = rows
            .filter(row => page.allowedTypes.includes(row.sheet_type))
            .sort(fiseCompareRows);
        fiseGimnaziuPublished.set(page.view, safeRows);
        randareFiseGimnaziu(page, true);
    } catch (error) {
        fiseGimnaziuPublished.delete(page.view);
        list.innerHTML = '<p class="alma-notice">Fișele nu sunt disponibile momentan. Încearcă din nou mai târziu.</p>';
        const count = document.querySelector(`[data-fise-count="${page.view}"]`);
        if (count) count.textContent = '';
        const more = document.querySelector(`[data-fise-more="${page.view}"]`);
        if (more) more.innerHTML = '';
        console.error(error);
    }
}

async function deschideFisaGimnaziu(view, id, button) {
    const page = FISE_GIMNAZIU_CONFIG.pages.find(item => item.view === view);
    const row = (fiseGimnaziuPublished.get(view) || []).find(item => String(item.id) === String(id));
    if (!page || !row?.file_path || !page.allowedTypes.includes(row.sheet_type)) return;
    button.disabled = true;
    const status = button.closest('.education-card')?.querySelector('.education-file-status');
    try {
        const { data, error } = await supabaseClient.auth.getSession();
        if (error) throw error;
        if (!data?.session) {
            afiseazaLogin();
            return;
        }
        const isPdf = /\.pdf$/i.test(row.file_name || '');
        const { data: signed, error: signError } = await supabaseClient.storage
            .from(FISE_GIMNAZIU_CONFIG.bucket)
            .createSignedUrl(row.file_path, 300, isPdf ? {} : { download: row.file_name });
        if (signError) throw signError;
        if (!signed?.signedUrl) throw new Error('Supabase nu a returnat URL-ul semnat.');
        if (isPdf) {
            await deschidePrevizualizarePDF(signed.signedUrl, true, row.file_name);
        } else {
            const link = document.createElement('a');
            link.href = signed.signedUrl;
            link.download = row.file_name || 'fisa';
            document.body.appendChild(link);
            link.click();
            link.remove();
        }
        if (status) status.textContent = '';
    } catch (error) {
        if (status) status.textContent = 'Nu am putut deschide fișierul. Încearcă din nou.';
        console.error(error);
    } finally {
        button.disabled = false;
    }
}

function initializeazaFiseGimnaziu() {
    FISE_GIMNAZIU_CONFIG.pages.forEach(page => {
        const list = document.querySelector(`[data-fise-list="${page.view}"]`);
        if (!list || list.dataset.initialized) return;
        list.dataset.initialized = 'true';
        list.addEventListener('click', event => {
            const button = event.target.closest('[data-fise-open]');
            if (button) deschideFisaGimnaziu(page.view, button.dataset.fiseOpen, button);
        });
        const more = document.querySelector(`[data-fise-more="${page.view}"]`);
        more?.addEventListener('click', event => {
            const button = event.target.closest('[data-fise-load-more]');
            if (!button) return;
            const current = fiseGimnaziuLimits.get(page.view) || FISE_GIMNAZIU_CONFIG.pageSize || 40;
            fiseGimnaziuLimits.set(page.view, current + (FISE_GIMNAZIU_CONFIG.pageSize || 40));
            randareFiseGimnaziu(page, false);
        });
        const filters = document.querySelector(`[data-fise-filters="${page.view}"]`);
        filters?.addEventListener('input', () => randareFiseGimnaziu(page, true));
        filters?.addEventListener('change', () => randareFiseGimnaziu(page, true));
    });

    const load = () => {
        const activeHash = window.location.hash;
        const page = FISE_GIMNAZIU_CONFIG.pages.find(item => activeHash === '#' + item.key);
        if (page) incarcaFiseGimnaziu(page);
    };
    window.addEventListener('hashchange', load);
    load();
}
