const RESET_PASSWORD_MIN_LENGTH = 12;
const CHEIE_ULTIMA_ACTIVITATE = "romana_ultima_activitate";

const pageTitle = document.getElementById("titluPagina");
const pageDescription = document.getElementById("descriere");
const resetPasswordForm = document.getElementById("resetPasswordForm");
const resetPasswordMessage = document.getElementById("resetPasswordMessage");
const resetPasswordButton = document.getElementById("resetPasswordButton");

function getInitialAuthCallback() {
    const hashRaw = (window.__INITIAL_AUTH_HASH__ ?? window.location.hash ?? "").replace(/^#/, "");
    const searchRaw = (window.__INITIAL_AUTH_SEARCH__ ?? window.location.search ?? "").replace(/^\?/, "");
    const hashParams = new URLSearchParams(hashRaw);
    const searchParams = new URLSearchParams(searchRaw);

    const type = hashParams.get("type") || searchParams.get("type") || "";
    const errorCode =
        hashParams.get("error_code") ||
        searchParams.get("error_code") ||
        hashParams.get("error") ||
        searchParams.get("error") ||
        "";

    return {
        type,
        errorCode,
        isEmailConfirmation: type === "signup" || type === "email"
    };
}

function resetPasswordIsStrong(password) {
    return password.length >= RESET_PASSWORD_MIN_LENGTH &&
        /[a-z]/.test(password) &&
        /[A-Z]/.test(password) &&
        /\d/.test(password);
}

function showResetPasswordMessage(text, isError = false) {
    resetPasswordMessage.textContent = text;
    resetPasswordMessage.classList.toggle("eroare", isError);
    resetPasswordMessage.classList.toggle("succes", !isError);
}

async function hasRecoverySession() {
    const { data, error } = await supabaseClient.auth.getSession();

    if (error) {
        throw error;
    }

    return Boolean(data && data.session);
}

async function handlePasswordReset(event) {
    event.preventDefault();

    const password = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;

    if (!resetPasswordIsStrong(password)) {
        showResetPasswordMessage(
            "Parola trebuie să aibă minimum 12 caractere, o literă mare, o literă mică și o cifră.",
            true
        );
        return;
    }

    if (password !== confirmPassword) {
        showResetPasswordMessage("Parolele nu coincid.", true);
        return;
    }

    resetPasswordButton.disabled = true;
    showResetPasswordMessage("Se salvează parola...");

    try {
        const { error } = await supabaseClient.auth.updateUser({ password });

        if (error) {
            throw error;
        }

        try {
            if (window.localStorage) {
                localStorage.setItem(CHEIE_ULTIMA_ACTIVITATE, Date.now().toString());
            }
        } catch (storageError) {
            console.warn("Nu am putut actualiza timestamp-ul local:", storageError);
        }

        resetPasswordForm.reset();
        showResetPasswordMessage("Parola a fost schimbată. Poți intra acum în cont.");
        window.setTimeout(() => {
            window.location.href = "index.html";
        }, 1500);
    } catch (error) {
        console.error("Password reset error:", error);
        const errMsg = String(error?.message || "").toLowerCase();
        const isSamePassword =
            error?.code === "same_password" ||
            errMsg.includes("different from the old password");
        showResetPasswordMessage(
            isSamePassword
                ? "Noua parolă trebuie să fie diferită de parola anterioară."
                : "Linkul de resetare a expirat sau nu mai este valid. Solicită un link nou.",
            true
        );
        resetPasswordButton.disabled = false;
    }
}

async function handleEmailConfirmation() {
    document.title = "Cont confirmat";
    if (pageTitle) pageTitle.textContent = "Cont confirmat";
    if (pageDescription) pageDescription.textContent = "Adresa ta de email a fost confirmată cu succes.";
    resetPasswordForm.classList.add("ascuns");
    resetPasswordButton.classList.add("ascuns");

    try {
        const { data, error } = await supabaseClient.auth.getSession();
        if (error) {
            throw error;
        }

        try {
            if (window.localStorage) {
                localStorage.setItem(CHEIE_ULTIMA_ACTIVITATE, Date.now().toString());
            }
        } catch (storageError) {
            console.warn("Nu am putut actualiza timestamp-ul local:", storageError);
        }

        if (data && data.session) {
            showResetPasswordMessage("Contul este activ. Te redirecționăm către pagina principală...");
        } else {
            showResetPasswordMessage("Contul a fost confirmat. Te redirecționăm către pagina principală pentru conectare...");
        }

        window.setTimeout(() => {
            window.location.replace("index.html");
        }, 800);
    } catch (error) {
        console.error("Email confirmation session error:", error);
        showResetPasswordMessage(
            "Contul a fost confirmat, dar sesiunea nu a putut fi pornită automat. Te poți conecta de pe pagina principală."
        );
    }
}

async function initializePasswordReset() {
    const authCallback = getInitialAuthCallback();

    if (authCallback.isEmailConfirmation && !authCallback.errorCode) {
        await handleEmailConfirmation();
        return;
    }

    if (authCallback.errorCode) {
        resetPasswordForm.classList.add("ascuns");
        resetPasswordButton.classList.add("ascuns");
        showResetPasswordMessage(
            "Linkul nu este valid sau a expirat. Dacă ai confirmat deja contul, te poți conecta pe pagina principală; pentru resetarea parolei, solicită un link nou.",
            true
        );
        return;
    }

    try {
        if (!(await hasRecoverySession())) {
            resetPasswordForm.classList.add("ascuns");
            resetPasswordButton.classList.add("ascuns");
            showResetPasswordMessage(
                "Linkul de resetare nu este valid sau a expirat. Solicită un link nou.",
                true
            );
        }
    } catch (error) {
        console.error("Password reset session error:", error);
        resetPasswordForm.classList.add("ascuns");
        resetPasswordButton.classList.add("ascuns");
        showResetPasswordMessage(
            "Nu am putut verifica linkul de resetare. Solicită un link nou.",
            true
        );
    }
}

resetPasswordForm.addEventListener("submit", handlePasswordReset);
initializePasswordReset();
