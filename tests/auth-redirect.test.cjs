const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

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

function makeEl(id, { classes = [], value = '' } = {}) {
    return {
        id,
        value,
        textContent: '',
        disabled: false,
        style: {},
        classList: makeClassList(classes),
        focus() {},
        reset() {},
        addEventListener() {}
    };
}

function loadAuth({ url = 'https://andreiasco.github.io/test/', oldActivity = false, session = null } = {}) {
    const parsed = new URL(url);
    const storage = new Map();
    if (oldActivity) {
        storage.set('romana_ultima_activitate', String(Date.now() - 20 * 60 * 1000));
    }

    const elements = new Map([
        ['authStatus', makeEl('authStatus')],
        ['logoutButton', makeEl('logoutButton', { classes: ['ascuns'] })],
        ['loginButton', makeEl('loginButton')],
        ['profileButton', makeEl('profileButton', { classes: ['ascuns'] })],
        ['adminPanel', makeEl('adminPanel', { classes: ['ascuns'] })],
        ['adminUser', makeEl('adminUser')],
        ['adminLink', makeEl('adminLink', { classes: ['ascuns'] })],
        ['loginModal', makeEl('loginModal', { classes: ['login-modal', 'ascuns'] })],
        ['loginTab', makeEl('loginTab', { classes: ['activ'] })],
        ['registerTab', makeEl('registerTab')],
        ['loginForm', makeEl('loginForm')],
        ['registerForm', makeEl('registerForm', { classes: ['ascuns'] })],
        ['loginEmail', makeEl('loginEmail', { value: 'elev@example.test' })],
        ['loginPassword', makeEl('loginPassword', { value: '' })],
        ['registerEmail', makeEl('registerEmail', { value: 'nou@example.test' })],
        ['registerPassword', makeEl('registerPassword', { value: 'ParolaPuternica1' })],
        ['registerRole', makeEl('registerRole', { value: 'elev' })],
        ['registerCounty', makeEl('registerCounty', {value:'Timiș'})],
        ['registerLocality', makeEl('registerLocality', {value:'Timișoara'})],
        ['registerSchool', makeEl('registerSchool', {value:'Școala Gimnazială Nr. 1'})],
        ['registerClass', makeEl('registerClass', {value:'a VII-a B'})],
        ['registerSubject', makeEl('registerSubject', {value:''})],
        ['registerStudentFields', makeEl('registerStudentFields')],
        ['registerTeacherFields', makeEl('registerTeacherFields')],
        ['loginMesaj', makeEl('loginMesaj')]
    ]);

    const calls = {
        signUp: [],
        resetPasswordForEmail: [],
        signOut: 0,
        replaceState: []
    };

    const location = {
        href: parsed.href,
        origin: parsed.origin,
        pathname: parsed.pathname,
        search: parsed.search,
        hash: parsed.hash,
        replace() {}
    };

    const history = {
        replaceState(state, title, nextUrl) {
            calls.replaceState.push(nextUrl);
            const updated = new URL(nextUrl, location.href);
            location.href = updated.href;
            location.pathname = updated.pathname;
            location.search = updated.search;
            location.hash = updated.hash;
        }
    };

    const document = {
        title: 'EDU ALMA',
        visibilityState: 'visible',
        getElementById: id => elements.get(id) || null,
        addEventListener() {}
    };

    const localStorage = {
        getItem: key => (storage.has(key) ? storage.get(key) : null),
        setItem: (key, val) => storage.set(key, String(val))
    };

    const sandbox = {
        URL,
        URLSearchParams,
        console,
        document,
        localStorage,
        location,
        history,
        estePaginaAdmin: false,
        setInterval: () => 1,
        addEventListener() {},
        supabaseClient: {
            from: () => ({
                select: () => ({
                    eq: () => ({
                        maybeSingle: async () => ({ data: { role: 'elev' }, error: null })
                    })
                })
            }),
            auth: {
                signInWithPassword: async () => ({
                    data: null,
                    error: { message: 'Email not confirmed' }
                }),
                signUp: async (payload) => {
                    calls.signUp.push(payload);
                    return { data: { user: { id: 'u1', email: payload.email }, session: null }, error: null };
                },
                resetPasswordForEmail: async (email, options) => {
                    calls.resetPasswordForEmail.push({ email, options });
                    return { data: {}, error: null };
                },
                getSession: async () => ({ data: { session }, error: null }),
                signOut: async () => {
                    calls.signOut += 1;
                    return { error: null };
                },
                onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } })
            }
        }
    };
    sandbox.window = sandbox;

    const context = vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/layout/login-modal.js'), 'utf8'), context);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/core/auth.js'), 'utf8'), context);
    return { w: sandbox, calls, el: id => elements.get(id) };
}

function loadResetPassword({ url = 'https://andreiasco.github.io/test/reset-password.html', session = null } = {}) {
    const parsed = new URL(url);
    const storage = new Map();
    const elements = new Map([
        ['titluPagina', makeEl('titluPagina')],
        ['descriere', makeEl('descriere')],
        ['resetPasswordForm', makeEl('resetPasswordForm')],
        ['resetPasswordMessage', makeEl('resetPasswordMessage')],
        ['resetPasswordButton', makeEl('resetPasswordButton')],
        ['newPassword', makeEl('newPassword')],
        ['confirmPassword', makeEl('confirmPassword')]
    ]);
    elements.get('titluPagina').textContent = 'Resetează parola';

    const calls = {
        replacedWith: [],
        timeouts: []
    };

    const location = {
        href: parsed.href,
        origin: parsed.origin,
        pathname: parsed.pathname,
        search: parsed.search,
        hash: parsed.hash,
        replace: target => { calls.replacedWith.push(target); }
    };

    const document = {
        title: 'Resetare parolă',
        getElementById: id => elements.get(id) || null
    };

    const localStorage = {
        getItem: key => (storage.has(key) ? storage.get(key) : null),
        setItem: (key, val) => storage.set(key, String(val))
    };

    const sandbox = {
        URL,
        URLSearchParams,
        console,
        document,
        localStorage,
        location,
        __INITIAL_AUTH_HASH__: parsed.hash,
        __INITIAL_AUTH_SEARCH__: parsed.search,
        setTimeout: (fn, delay) => {
            calls.timeouts.push({ fn, delay });
            return calls.timeouts.length;
        },
        supabaseClient: {
            auth: {
                getSession: async () => ({ data: { session }, error: null }),
                updateUser: async () => ({ data: {}, error: null })
            }
        }
    };
    sandbox.window = sandbox;

    const context = vm.createContext(sandbox);
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../js/site/reset-password.js'), 'utf8'), context);
    return { w: sandbox, calls, storage, el: id => elements.get(id) };
}

test('signUp passes emailRedirectTo pointing to the allowlisted reset-password.html under the repo subpath', async () => {
    const f = loadAuth({ url: 'https://andreiasco.github.io/test/#acasa' });
    await f.w.inregistreazaUtilizator();
    assert.equal(f.calls.signUp.length, 1);
    assert.equal(
        f.calls.signUp[0].options.emailRedirectTo,
        'https://andreiasco.github.io/test/reset-password.html'
    );
    assert.equal(f.calls.signUp[0].options.data.role, 'elev');
    assert.match(f.el('loginMesaj').textContent, /email de confirmare/i);
    assert.doesNotMatch(f.el('loginMesaj').textContent, /Cont creat/i);
});

test('loginUtilizator tells the user when the account email is not confirmed yet', async () => {
    const f = loadAuth({ url: 'https://andreiasco.github.io/test/#acasa' });
    f.el('loginPassword').value = 'ParolaPuternica1';
    await f.w.loginUtilizator();
    assert.match(f.el('loginMesaj').textContent, /nu este încă confirmat/i);
});

test('resetPasswordForEmail passes redirectTo preserving the GitHub Pages repo subpath', async () => {
    const f = loadAuth({ url: 'https://andreiasco.github.io/test/index.html#acasa' });
    await f.w.reseteazaParola();
    assert.equal(f.calls.resetPasswordForEmail.length, 1);
    assert.equal(
        f.calls.resetPasswordForEmail[0].options.redirectTo,
        'https://andreiasco.github.io/test/reset-password.html'
    );
});

test('reset-password.html handles type=signup confirmation, updates activity, hides form, and redirects to index.html', async () => {
    const f = loadResetPassword({
        url: 'https://andreiasco.github.io/test/reset-password.html#access_token=tok&refresh_token=ref&type=signup',
        session: { user: { id: 'u1', email: 'nou@example.test' } }
    });
    await new Promise(resolve => setImmediate(resolve));

    assert.equal(f.el('titluPagina').textContent, 'Cont confirmat');
    assert.equal(f.el('resetPasswordForm').classList.contains('ascuns'), true);
    assert.equal(f.el('resetPasswordButton').classList.contains('ascuns'), true);
    assert.match(f.el('resetPasswordMessage').textContent, /activ/i);
    assert.ok(f.storage.get('romana_ultima_activitate'));
    assert.equal(f.calls.timeouts.length, 1);
    f.calls.timeouts[0].fn();
    assert.deepEqual(f.calls.replacedWith, ['index.html']);
});

test('reset-password.html keeps password reset form visible for type=recovery', async () => {
    const f = loadResetPassword({
        url: 'https://andreiasco.github.io/test/reset-password.html#access_token=tok&refresh_token=ref&type=recovery',
        session: { user: { id: 'u1', email: 'elev@example.test' } }
    });
    await new Promise(resolve => setImmediate(resolve));

    assert.equal(f.el('titluPagina').textContent, 'Resetează parola');
    assert.equal(f.el('resetPasswordForm').classList.contains('ascuns'), false);
    assert.equal(f.calls.timeouts.length, 0);
});

test('reset-password.html shows error and hides form when link has expired error hash', async () => {
    const f = loadResetPassword({
        url: 'https://andreiasco.github.io/test/reset-password.html#error=access_denied&error_code=otp_expired'
    });
    await new Promise(resolve => setImmediate(resolve));

    assert.equal(f.el('resetPasswordForm').classList.contains('ascuns'), true);
    assert.match(f.el('resetPasswordMessage').textContent, /expirat/i);
    assert.equal(f.el('resetPasswordMessage').classList.contains('eroare'), true);
});

test('returning from a confirmation link after >10 minutes of inactivity does not trigger auto-logout', async () => {
    const f = loadAuth({
        url: 'https://andreiasco.github.io/test/index.html#access_token=tok&refresh_token=ref&type=signup',
        oldActivity: true,
        session: { user: { id: 'u1', email: 'nou@example.test' } }
    });
    await f.w.verificaSesiunea();
    assert.equal(f.calls.signOut, 0);
    assert.equal(f.el('authStatus').textContent, 'Conectat: nou@example.test');
});

test('returning with an expired confirmation link error opens login modal and shows an error message', async () => {
    const f = loadAuth({
        url: 'https://andreiasco.github.io/test/index.html#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired'
    });
    await f.w.verificaSesiunea();
    assert.equal(f.el('loginModal').classList.contains('ascuns'), false);
    assert.match(f.el('loginMesaj').textContent, /expirat/i);
    assert.equal(f.w.location.hash, '');
    assert.deepEqual(f.calls.replaceState, ['/test/index.html']);
});

test('student signup saves trimmed school details and class without a teaching subject', async () => {
    const f=loadAuth();f.el('registerSchool').value='  Școala Nr. 2  ';
    await f.w.inregistreazaUtilizator();
    const data=f.calls.signUp[0].options.data;
    assert.equal(data.school_county,'Timiș');assert.equal(data.school_locality,'Timișoara');
    assert.equal(data.school_name,'Școala Nr. 2');assert.equal(data.student_class,'a VII-a B');assert.equal(data.teaching_subject,null);
});
test('teacher signup requires and saves subject without submitting a stale student class', async () => {
    const f=loadAuth();f.el('registerRole').value='profesor';f.w.actualizeazaCampuriInscriere();
    assert.equal(f.el('registerClass').disabled,true);assert.equal(f.el('registerSubject').required,true);
    assert.equal(f.el('registerStudentFields').hidden,true);assert.equal(f.el('registerTeacherFields').hidden,false);
    await f.w.inregistreazaUtilizator();assert.equal(f.calls.signUp.length,0);
    f.el('registerSubject').value='Matematică';await f.w.inregistreazaUtilizator();
    assert.equal(f.calls.signUp[0].options.data.teaching_subject,'Matematică');assert.equal(f.calls.signUp[0].options.data.student_class,null);
    f.el('registerRole').value='elev';f.w.actualizeazaCampuriInscriere();
    assert.equal(f.el('registerClass').required,true);assert.equal(f.el('registerSubject').disabled,true);
});
test('missing or invalid school information blocks account creation', async () => {
    for (const [id,value] of [['registerCounty','Invalid'],['registerLocality','  '],['registerSchool',''],['registerClass',''],['registerSchool','a'.repeat(201)]]) {
        const f=loadAuth();f.el(id).value=value;await f.w.inregistreazaUtilizator();assert.equal(f.calls.signUp.length,0,id);
    }
});

test('signup shows actionable provider errors without blaming school data', async () => {
    const cases=[
        [{code:'over_email_send_rate_limit'},/Limita de emailuri/],
        [{code:'email_address_not_authorized'},/SMTP/],
        [{code:'user_already_exists'},/Există deja un cont/],
        [{code:'unexpected_failure',message:'Database error saving new user'},/baza de date/],
        [{message:'Error sending confirmation email'},/confirmare nu a putut fi trimis/],
        [{name:'AuthRetryableFetchError'},/Conexiunea/]
    ];
    for (const [error,expected] of cases) {
        const f=loadAuth();f.w.supabaseClient.auth.signUp=async()=>({data:null,error});
        await f.w.inregistreazaUtilizator();assert.match(f.el('loginMesaj').textContent,expected);
    }
});
test('repeated signup clicks make only one in-flight request and failure allows retry', async () => {
    const f=loadAuth();let done,count=0;
    f.w.supabaseClient.auth.signUp=()=>{count++;return new Promise(resolve=>{done=resolve})};
    const pending=f.w.inregistreazaUtilizator();await f.w.inregistreazaUtilizator();assert.equal(count,1);
    done({data:null,error:{code:'over_request_rate_limit'}});await pending;
    f.w.supabaseClient.auth.signUp=async()=>{count++;return {data:{session:null,user:{id:'qa'}},error:null}};
    await f.w.inregistreazaUtilizator();assert.equal(count,2);assert.match(f.el('loginMesaj').textContent,/email de confirmare/i);
});
