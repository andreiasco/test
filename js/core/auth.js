// ======================================================
// LOGIN MODAL
// ======================================================

function afiseazaLogin() {

    document
        .getElementById(
            "loginModal"
        )
        .classList.remove(
            "ascuns"
        );


    document
        .getElementById(
            "loginEmail"
        )
        .focus();

}


function curataParoleAuth() {
    const loginPass = document.getElementById("loginPassword");
    const registerPass = document.getElementById("registerPassword");
    if (loginPass) loginPass.value = "";
    if (registerPass) registerPass.value = "";
}

function inchideLogin() {

    document
        .getElementById(
            "loginModal"
        )
        ?.classList.add(
            "ascuns"
        );


    const mesaj = document.getElementById("loginMesaj");
    if (mesaj) mesaj.textContent = "";
    curataParoleAuth();

}


// ======================================================
// LOGIN ȘI REGISTER
// ======================================================

const LUNGIME_MINIMA_PAROLA = 12;
let rolUtilizatorCurent = null;
let authStateVersion = 0;
let utilizatorAutentificatCurentId = null;

function normalizeazaEmail(email) {
    return email.trim().toLowerCase();
}

function parolaEstePuternica(password) {
    return password.length >= LUNGIME_MINIMA_PAROLA &&
        /[a-z]/.test(password) &&
        /[A-Z]/.test(password) &&
        /\d/.test(password);
}

function obtineUrlSite(pagina = "index.html") {
    return new URL(pagina, window.location.href).href;
}

function citesteParametriCallbackAuth() {
    const hashRaw = (window.__INITIAL_AUTH_HASH__ ?? window.location.hash ?? "").replace(/^#/, "");
    const searchRaw = (window.__INITIAL_AUTH_SEARCH__ ?? window.location.search ?? "").replace(/^\?/, "");
    const hashParams = new URLSearchParams(hashRaw);
    const searchParams = new URLSearchParams(searchRaw);

    const areToken =
        hashParams.has("access_token") ||
        hashParams.has("refresh_token") ||
        searchParams.has("code") ||
        searchParams.has("token_hash");

    const errorCode =
        hashParams.get("error_code") ||
        searchParams.get("error_code") ||
        hashParams.get("error") ||
        searchParams.get("error") ||
        "";

    const errorDescription =
        hashParams.get("error_description") ||
        searchParams.get("error_description") ||
        "";

    const type =
        hashParams.get("type") ||
        searchParams.get("type") ||
        "";

    return {
        esteCallback: areToken || Boolean(errorCode),
        areToken,
        errorCode,
        errorDescription,
        type
    };
}

function schimbaAuthForm(formular) {

    const esteRegister = formular === "register";

    document.getElementById("loginForm").classList.toggle("ascuns", esteRegister);
    document.getElementById("registerForm").classList.toggle("ascuns", !esteRegister);
    document.getElementById("loginTab").classList.toggle("activ", !esteRegister);
    document.getElementById("registerTab").classList.toggle("activ", esteRegister);
    document.getElementById("loginMesaj").textContent = "";

}

async function loginUtilizator() {

    let email =
        document
            .getElementById(
                "loginEmail"
            )
            .value
            .trim();

    email = normalizeazaEmail(email);


    const password =
        document
            .getElementById(
                "loginPassword"
            )
            .value;


    const mesaj =
        document.getElementById(
            "loginMesaj"
        );


    if (
        !email ||
        !password
    ) {

        mesaj.textContent =
            "Completează emailul și parola.";

        mesaj.style.color =
            "#c62828";

        return;

    }


    mesaj.textContent =
        "Se verifică datele...";

    mesaj.style.color =
        "#7b2450";


    try {

        const {
            data,
            error
        } =
            await supabaseClient.auth
                .signInWithPassword({
                    email:
                        email,

                    password:
                        password
                });


        if (error) {

            throw error;

        }


        if (
            !data ||
            !data.user
        ) {

            throw new Error(
                "Autentificarea nu a reușit."
            );

        }


        inchideLogin();

        actualizeazaStareAutentificare(data.user);
        afiseazaAdmin(data.user);


    } catch (error) {

        console.error(
            "Login error:",
            error
        );

        const mesajEroare = String(error?.message || "").toLowerCase();
        mesaj.textContent = mesajEroare.includes("email not confirmed")
            ? "Contul nu este încă confirmat. Apasă pe linkul de confirmare din email înainte să te conectezi."
            : "Email sau parolă incorectă.";

        mesaj.style.color =
            "#c62828";

    }
}

function actualizeazaCampuriInscriere() {
    const profesor = document.getElementById("registerRole")?.value === "profesor";
    const elevFields = document.getElementById("registerStudentFields");
    const profesorFields = document.getElementById("registerTeacherFields");
    if (elevFields) elevFields.hidden = profesor;
    if (profesorFields) profesorFields.hidden = !profesor;
    const clasa = document.getElementById("registerClass");
    const materie = document.getElementById("registerSubject");
    if (clasa) { clasa.disabled = profesor; clasa.required = !profesor; }
    if (materie) { materie.disabled = !profesor; materie.required = profesor; }
}

let inregistrareInCurs = false;
function mesajEroareInscriere(error) {
    const code = error?.code || "";
    const messages = {
        over_email_send_rate_limit: "Limita de emailuri de confirmare a fost atinsă. Așteaptă înainte să încerci din nou; dacă problema persistă, administratorul trebuie să verifice serviciul de email Supabase.",
        over_request_rate_limit: "Prea multe încercări într-un timp scurt. Așteaptă câteva minute și încearcă din nou.",
        email_address_invalid: "Adresa de email nu este validă. Verifică adresa introdusă.",
        email_address_not_authorized: "Serviciul de email nu permite trimiterea confirmării către această adresă. Administratorul trebuie să configureze un serviciu SMTP în Supabase.",
        user_already_exists: "Există deja un cont cu această adresă. Încearcă autentificarea sau resetarea parolei.",
        email_exists: "Există deja un cont cu această adresă. Încearcă autentificarea sau resetarea parolei.",
        signup_disabled: "Crearea conturilor este dezactivată momentan. Contactează administratorul.",
        email_provider_disabled: "Înregistrarea prin email nu este activată în Supabase. Contactează administratorul.",
        weak_password: "Parola nu îndeplinește cerințele serviciului. Alege o parolă mai puternică, de minimum 12 caractere.",
        captcha_failed: "Verificarea CAPTCHA a eșuat. Administratorul trebuie să verifice integrarea formularului.",
        hook_timeout: "Serviciul de creare a contului nu a răspuns la timp. Încearcă din nou mai târziu."
    };
    if (messages[code]) return messages[code];
    const detail = String(error?.message || "");
    if (/database error|saving new user/i.test(detail)) return "Contul nu a putut fi salvat în baza de date. Administratorul trebuie să verifice logurile Auth și triggerul de creare a profilului în Supabase.";
    if (/sending confirmation email|smtp/i.test(detail)) return "Emailul de confirmare nu a putut fi trimis. Administratorul trebuie să verifice configurația SMTP în Supabase.";
    if (error?.status === 429) return messages.over_request_rate_limit;
    if (error?.name === "AuthRetryableFetchError" || error instanceof TypeError) return "Conexiunea cu serviciul de conturi a eșuat. Verifică internetul și încearcă din nou.";
    const reference = /^[a-z0-9_]{1,60}$/i.test(code) ? " Cod eroare: " + code + "." : "";
    return "Serviciul de conturi nu a putut finaliza înregistrarea. Încearcă din nou mai târziu." + reference;
}

async function inregistreazaUtilizator() {
    if (inregistrareInCurs) return;

    const email = normalizeazaEmail(document.getElementById("registerEmail").value);
    const password = document.getElementById("registerPassword").value;
    const role = document.getElementById("registerRole").value;
    const mesaj = document.getElementById("loginMesaj");

    if (!email || !password || !["elev", "profesor"].includes(role)) {
        mesaj.textContent = "Completează toate câmpurile și alege un rol valid.";
        mesaj.style.color = "#c62828";
        return;
    }

    if (!parolaEstePuternica(password)) {
        mesaj.textContent = "Parola trebuie să aibă minimum 12 caractere, o literă mare, o literă mică și o cifră.";
        mesaj.style.color = "#c62828";
        return;
    }

    const field = id => String(document.getElementById(id)?.value || "").trim();
    const school_county = field("registerCounty");
    const school_locality = field("registerLocality");
    const school_name = field("registerSchool");
    const student_class = role === "elev" ? field("registerClass") : null;
    const teaching_subject = role === "profesor" ? field("registerSubject") : null;
    const counties = typeof JUDETE_INSCRIERE !== "undefined" ? JUDETE_INSCRIERE : [];
    if (!counties.includes(school_county) || !school_locality || school_locality.length > 100 ||
        !school_name || school_name.length > 200 ||
        (role === "elev" && (!student_class || student_class.length > 40)) ||
        (role === "profesor" && (!teaching_subject || teaching_subject.length > 120))) {
        mesaj.textContent = "Completează județul, localitatea, numele școlii și " + (role === "elev" ? "clasa." : "materia predată.");
        mesaj.style.color = "#c62828";
        return;
    }

    inregistrareInCurs = true;
    const submitButton = document.getElementById("registerSubmit");
    if (submitButton) submitButton.disabled = true;
    mesaj.textContent = "Se creează contul...";
    mesaj.style.color = "#7b2450";

    try {
        const { data, error } = await supabaseClient.auth.signUp({
            email,
            password,
            options: {
                // Folosim reset-password.html deoarece este singurul Redirect URL permis în Supabase;
                // pagina detectează type=signup și redirecționează automat către index.html.
                emailRedirectTo: obtineUrlSite("reset-password.html"),
                data: {
                    role, school_county, school_locality, school_name,
                    student_class, teaching_subject
                }
            }
        });

        if (error) {
            throw error;
        }

        if (data.session && data.user) {
            inchideLogin();
            actualizeazaStareAutentificare(data.user);
            afiseazaAdmin(data.user);
        } else {
            curataParoleAuth();
            mesaj.textContent = "Ți-am trimis un email de confirmare. Contul va deveni activ abia după ce apeși pe linkul din email (verifică și folderul Spam).";
            mesaj.style.color = "#2e7d32";
        }
    } catch (error) {
        console.error("Register error:", error);
        mesaj.textContent = mesajEroareInscriere(error);
        mesaj.style.color = "#c62828";
    } finally {
        inregistrareInCurs = false;
        if (submitButton) submitButton.disabled = false;
    }
}

function loginAdmin() {
    return loginUtilizator();
}


// ======================================================
// RESETARE PAROLĂ
// ======================================================

async function reseteazaParola() {

    let email =
        document
            .getElementById(
                "loginEmail"
            )
            .value
            .trim();

    email = normalizeazaEmail(email);


    const mesaj =
        document.getElementById(
            "loginMesaj"
        );


    if (!email) {

        mesaj.textContent =
            "Introdu emailul pentru resetarea parolei.";

        mesaj.style.color =
            "#c62828";

        return;

    }


    mesaj.textContent =
        "Se trimite emailul de resetare...";

    mesaj.style.color =
        "#7b2450";


    try {

        const {
            error
        } =
            await supabaseClient.auth
                .resetPasswordForEmail(
                    email,
                    {
                        redirectTo: obtineUrlSite("reset-password.html")
                    }
                );


        if (error) {

            throw error;

        }


        mesaj.textContent =
            "Emailul de resetare a fost trimis. Verifică Inbox și Spam.";

        mesaj.style.color =
            "#2e7d32";


    } catch (error) {

        console.error(
            "Eroare resetare parolă:",
            error
        );

        mesaj.textContent =
            "Dacă adresa este validă, vei primi instrucțiunile de resetare pe email.";

        mesaj.style.color =
            "#c62828";

    }
}


// ======================================================
// AFIȘEAZĂ ADMIN
// ======================================================

async function obtineRolUtilizator(user) {

    const { data, error } = await supabaseClient
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .maybeSingle();

    if (error) {
        console.error("Profile error:", error);
        return null;
    }

    return data ? data.role : null;
}

async function actualizeazaStareAutentificare(user) {

    const stateVersion = ++authStateVersion;
    utilizatorAutentificatCurentId = user?.id || null;

    const status = document.getElementById("authStatus");
    const logoutButton = document.getElementById("logoutButton");
    const loginButton = document.getElementById("loginButton");
    const profileButton = document.getElementById("profileButton");

    if (!status || !logoutButton) {
        return;
    }

    status.textContent = "Conectat: " + (user.email || "utilizator");
    status.classList.add("signed-in");
    logoutButton.classList.remove("ascuns");
    loginButton?.classList.add("ascuns");
    if (typeof setAiAccess === "function") setAiAccess(true);

    const role = await obtineRolUtilizator(user);
    if (stateVersion !== authStateVersion) return;
    rolUtilizatorCurent = role;
    window.QuizLeaderboard?.setUser?.(user, role);
    if (typeof seteazaAccesQuiz === "function") seteazaAccesQuiz(true);
    if (role !== "elev" && typeof reseteazaProfilElev === "function") reseteazaProfilElev();

    // Profilul de progres (elev) si tab-ul de cont (profesor) sunt specifice fiecarui rol.
    if (role === "elev") {
        if (typeof rolContActiv !== "undefined") rolContActiv = null;
        profileButton?.classList.remove("ascuns");
        if (typeof actualizeazaProfilElev === "function") actualizeazaProfilElev(user);
    } else if (role === "profesor") {
        profileButton?.classList.remove("ascuns");
        if (typeof activeazaProfilProfesor === "function") activeazaProfilProfesor(user);
    } else {
        if (typeof rolContActiv !== "undefined") rolContActiv = null;
        profileButton?.classList.add("ascuns");
        if (typeof inchideProfilElev === "function") inchideProfilElev();
    }

}

function actualizeazaStareDelogata() {

    authStateVersion++;
    utilizatorAutentificatCurentId = null;
    curataParoleAuth();

    const status = document.getElementById("authStatus");
    const logoutButton = document.getElementById("logoutButton");
    const loginButton = document.getElementById("loginButton");
    const profileButton = document.getElementById("profileButton");

    if (!status || !logoutButton) {
        return;
    }

    status.textContent = "Neautentificat";
    status.classList.remove("signed-in");
    logoutButton.classList.add("ascuns");
    loginButton?.classList.remove("ascuns");
    profileButton?.classList.add("ascuns");
    rolUtilizatorCurent = null;
    window.QuizLeaderboard?.setUser?.(null, null);
    if (typeof seteazaAccesQuiz === "function") seteazaAccesQuiz(false);
    if (typeof rolContActiv !== "undefined") rolContActiv = null;
    if (typeof reseteazaProfilElev === "function") reseteazaProfilElev();
    if (typeof inchideProfilElev === "function") inchideProfilElev();
    if (typeof setAiAccess === "function") setAiAccess(false);

}

async function afiseazaAdmin(user) {

    const stateVersion = authStateVersion;

    const panel =
        document.getElementById(
            "adminPanel"
        );


    const adminUser =
        document.getElementById(
            "adminUser"
        );

    const adminLink =
        document.getElementById("adminLink");


    if (
        !panel ||
        !adminUser
    ) {

        return;

    }


    const role = await obtineRolUtilizator(user);
    if (stateVersion !== authStateVersion) return;

    if (role !== "admin") {
        panel.classList.add("ascuns");

        if (adminLink) {
            adminLink.classList.add("ascuns");
        }

        if (estePaginaAdmin) {
            window.location.replace("index.html");
        }

        return;
    }

    panel.classList.toggle("ascuns", !estePaginaAdmin);

    if (adminLink) {
        adminLink.classList.remove("ascuns");
    }


    adminUser.textContent =
        "Conectat ca: " +
        user.email;


    if (!estePaginaAdmin) {
        return;
    }

    incarcaListaPDF();
    incarcaAutoriAdmin();
    incarcaOpereAdmin();
    incarcaListaAutoriSelect();
    incarcaLimbaAdmin();
    if (typeof initializeazaQuizAdmin === "function") initializeazaQuizAdmin();
    if (typeof incarcaQuizuriAdmin === "function") incarcaQuizuriAdmin();
    if (typeof incarcaContAdmin === "function") incarcaContAdmin();
    if (typeof incarcaRevistaAdmin === "function") incarcaRevistaAdmin();
    if (typeof incarcaNumereRevistaAdmin === "function") incarcaNumereRevistaAdmin();
    if (typeof initializeazaEditoareEducationale === "function") initializeazaEditoareEducationale();
    if (typeof initializeazaFiseGimnaziuAdmin === "function") initializeazaFiseGimnaziuAdmin();

}


// ======================================================
// LOGOUT
// ======================================================

async function logoutUtilizator() {

    try {

        const {
            error
        } =
            await supabaseClient.auth
                .signOut();


        if (error) {

            throw error;

        }


        document.getElementById("adminPanel")?.classList.add("ascuns");
        actualizeazaStareDelogata();

        if (estePaginaAdmin) {
            window.location.replace("index.html");
        }


    } catch (error) {

        console.error(
            error
        );

        alert(
            "Nu am putut realiza deconectarea."
        );

    }
}

function logoutAdmin() {
    return logoutUtilizator();
}


// ======================================================
// UTILIZATOR AUTENTIFICAT
// ======================================================

async function utilizatorAutentificat() {

    const {
        data,
        error
    } =
        await supabaseClient.auth
            .getUser();


    if (error) {

        console.error(
            error
        );

        return null;

    }


    if (
        !data ||
        !data.user
    ) {

        return null;

    }


    const user = data.user;
    const role = await obtineRolUtilizator(user);

    if (role !== "admin") {
        return null;
    }

    return user;
}


// ======================================================
// AUTO-DELOGARE DUPĂ ABSENȚĂ (10 minute)
// ======================================================

const CHEIE_ULTIMA_ACTIVITATE = "romana_ultima_activitate";
const LIMITA_ABSENTA_MS = 10 * 60 * 1000; // 10 minute

function noteazaActivitate() {
    try {
        localStorage.setItem(CHEIE_ULTIMA_ACTIVITATE, Date.now().toString());
    } catch (error) {
        console.warn("Nu am putut salva timestamp-ul de activitate.", error);
    }
}

const callbackAuthInitial = citesteParametriCallbackAuth();
if (callbackAuthInitial.esteCallback) {
    noteazaActivitate();
}

function afiseazaEroareCallbackAuth(callback) {
    if (!callback || !callback.errorCode) return;

    const modal = document.getElementById("loginModal");
    const mesaj = document.getElementById("loginMesaj");

    if (modal && mesaj) {
        if (typeof schimbaAuthForm === "function" && document.getElementById("loginForm")) {
            schimbaAuthForm("login");
        }
        modal.classList.remove("ascuns");
        mesaj.textContent =
            "Linkul de confirmare a expirat sau a fost deja folosit. Încearcă să te conectezi sau creează un cont nou.";
        mesaj.style.color = "#c62828";
    }

    if (window.history && typeof window.history.replaceState === "function") {
        window.history.replaceState({}, document.title, window.location.pathname);
    }
}

function aExpiratAbsenta() {
    try {
        const ultima = Number(localStorage.getItem(CHEIE_ULTIMA_ACTIVITATE));
        if (!ultima) return false;
        return (Date.now() - ultima) > LIMITA_ABSENTA_MS;
    } catch {
        return false;
    }
}

let delogareAbsentaInCurs = null;

// Verifică dacă utilizatorul a lipsit de pe site peste limita permisă
// (tab închis/ascuns sau pagină nouă) și, dacă da, îl deloghează.
async function verificaAbsentaSiDelogheaza() {

    if (delogareAbsentaInCurs) {
        return await delogareAbsentaInCurs;
    }

    const trebuieDelogat = aExpiratAbsenta();

    if (!trebuieDelogat) {
        noteazaActivitate();
        return false;
    }

    delogareAbsentaInCurs = (async () => {
        try {
            const { data } = await supabaseClient.auth.getSession();

            if (data && data.session) {
                const { error } = await supabaseClient.auth.signOut();
                if (error) throw error;
            }

            noteazaActivitate();
            return true;
        } catch (error) {
            console.error("Eroare auto-delogare după absență:", error);
            return false;
        } finally {
            delogareAbsentaInCurs = null;
        }
    })();

    return await delogareAbsentaInCurs;

}

document.addEventListener("visibilitychange", function () {

    if (document.visibilityState === "visible") {
        verificaAbsentaSiDelogheaza();
    } else {
        noteazaActivitate();
    }

});

function noteazaActivitateDacaVizibil() {
    if (document.visibilityState === "visible") {
        noteazaActivitate();
    }
}

window.addEventListener("beforeunload", noteazaActivitateDacaVizibil);
window.addEventListener("pagehide", noteazaActivitateDacaVizibil);
window.addEventListener("focus", verificaAbsentaSiDelogheaza);

// Reîmprospătează timestamp-ul doar cât tab-ul e efectiv vizibil,
// altfel un tab lăsat deschis în fundal nu ar mai expira niciodată.
setInterval(function () {
    if (document.visibilityState === "visible") {
        verificaAbsentaSiDelogheaza();
    }
}, 60 * 1000);


// ======================================================
// VERIFICĂ SESIUNEA
// ======================================================

async function verificaSesiunea() {

    try {

        if (callbackAuthInitial.errorCode) {
            afiseazaEroareCallbackAuth(callbackAuthInitial);
        }

        if (callbackAuthInitial.esteCallback) {
            noteazaActivitate();
        } else {
            await verificaAbsentaSiDelogheaza();
        }

        const {
            data,
            error
        } =
            await supabaseClient.auth
                .getSession();


        if (error) {

            throw error;

        }


        if (
            data &&
            data.session
        ) {

            actualizeazaStareAutentificare(data.session.user);

            afiseazaAdmin(
                data.session.user
            );

        } else {

            actualizeazaStareDelogata();

            if (estePaginaAdmin) {
                window.location.replace("index.html");
            }

        }


    } catch (error) {

        console.error(
            "Session error:",
            error
        );

    }
}


// ======================================================
// AUTH STATE
// ======================================================

supabaseClient.auth.onAuthStateChange(
    (event, session) => {

        console.log(
            "Auth:",
            event
        );


        if (session) {

            const absentaExpirata = !callbackAuthInitial.esteCallback && aExpiratAbsenta();
            if (delogareAbsentaInCurs || (absentaExpirata && (event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED" || document.visibilityState === "hidden"))) {
                verificaAbsentaSiDelogheaza();
                return;
            }

            if (document.visibilityState === "visible") {
                noteazaActivitate();
            }

            if (event === "TOKEN_REFRESHED" && utilizatorAutentificatCurentId === session.user.id) {
                return;
            }

            actualizeazaStareAutentificare(session.user);

            afiseazaAdmin(
                session.user
            );

        } else {

            actualizeazaStareDelogata();

            const panel =
                document.getElementById(
                    "adminPanel"
                );


            if (panel) {

                panel.classList.add(
                    "ascuns"
                );

            }

            const adminLink =
                document.getElementById("adminLink");

            if (adminLink) {
                adminLink.classList.add("ascuns");
            }

            if (estePaginaAdmin) {
                window.location.replace("index.html");
            }

        }

    }
);


// ======================================================
// TASTE LOGIN
// ======================================================

document.addEventListener(
    "keydown",
    function (event) {

        const modal =
            document.getElementById(
                "loginModal"
            );


        if (
            event.key === "Enter" &&
            modal &&
            !modal.classList.contains(
                "ascuns"
            )
        ) {

            const tag = event.target?.tagName;
            if (tag === "BUTTON" || tag === "A" || tag === "SELECT") {
                return;
            }
            event.preventDefault?.();

            const registerForm = document.getElementById("registerForm");
            if (registerForm && !registerForm.classList.contains("ascuns")) {
                inregistreazaUtilizator();
            } else {
                loginAdmin();
            }

        }


        if (
            event.key === "Escape" &&
            modal &&
            !modal.classList.contains(
                "ascuns"
            )
        ) {

            inchideLogin();

        }

    }
);


// ======================================================
