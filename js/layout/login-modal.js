// Componentă de layout: login-modal.js
const JUDETE_INSCRIERE = ["Alba", "Arad", "Argeș", "Bacău", "Bihor", "Bistrița-Năsăud", "Botoșani", "Brăila", "Brașov", "București", "Buzău", "Călărași", "Caraș-Severin", "Cluj", "Constanța", "Covasna", "Dâmbovița", "Dolj", "Galați", "Giurgiu", "Gorj", "Harghita", "Hunedoara", "Ialomița", "Iași", "Ilfov", "Maramureș", "Mehedinți", "Mureș", "Neamț", "Olt", "Prahova", "Sălaj", "Satu Mare", "Sibiu", "Suceava", "Teleorman", "Timiș", "Tulcea", "Vâlcea", "Vaslui", "Vrancea"];
const LOGIN_MODAL_HTML = `

<div
    id="loginModal"
    class="login-modal ascuns"
    role="dialog"
    aria-modal="true">

    <div class="login-box">

        <button
            class="inchide-login"
            onclick="inchideLogin()">

            ✕

        </button>

        <h2>🔐 Contul tău</h2>

        <div class="auth-tabs">
            <button id="loginTab" class="auth-tab activ" onclick="schimbaAuthForm('login')">Autentificare</button>
            <button id="registerTab" class="auth-tab" onclick="schimbaAuthForm('register')">Înregistrare</button>
        </div>

        <div id="loginForm" class="auth-form">
            <p>Intră în contul tău.</p>
            <input type="email" id="loginEmail" placeholder="Email" autocomplete="email" required>
            <input type="password" id="loginPassword" placeholder="Parolă" autocomplete="current-password" required>
            <button class="login-btn" onclick="loginUtilizator()">🔐 Intră în cont</button>
            <button class="login-btn reset-btn" type="button" onclick="reseteazaParola()">🔑 Am uitat parola</button>
        </div>

        <div id="registerForm" class="auth-form ascuns">
            <p>Creează un cont de profesor sau elev.</p>
            <input type="email" id="registerEmail" placeholder="Email" autocomplete="email" required>
            <input type="password" id="registerPassword" placeholder="Parolă (12 caractere, literă mare, literă mică, cifră)" autocomplete="new-password" minlength="12" required>
            <label for="registerRole">Tipul contului</label>
            <select id="registerRole" onchange="actualizeazaCampuriInscriere()">
                <option value="elev">Elev</option>
                <option value="profesor">Profesor</option>
            </select>
            <label for="registerCounty">Județ / București</label>
            <select id="registerCounty" required>
                <option value="">Alege județul</option>
                ${JUDETE_INSCRIERE.map(judet => `<option value="${judet}">${judet}</option>`).join("")}
            </select>
            <label for="registerLocality">Localitate</label>
            <input id="registerLocality" type="text" placeholder="Ex.: Timișoara" autocomplete="address-level2" maxlength="100" required>
            <label for="registerSchool">Numele școlii</label>
            <input id="registerSchool" type="text" placeholder="Ex.: Școala Gimnazială Nr. 1" autocomplete="organization" maxlength="200" required>
            <div id="registerStudentFields">
                <label for="registerClass">Clasa</label>
                <input id="registerClass" type="text" placeholder="Ex.: a VII-a B sau pregătitoare" maxlength="40" required>
            </div>
            <div id="registerTeacherFields" hidden>
                <label for="registerSubject">Materia predată</label>
                <input id="registerSubject" type="text" placeholder="Ex.: Limba și literatura română" maxlength="120" disabled>
            </div>
            <button id="registerSubmit" class="login-btn" onclick="inregistreazaUtilizator()">📝 Creează cont</button>
        </div>

        <p id="loginMesaj" role="status" aria-live="polite"></p>

    </div>

</div>
`;
