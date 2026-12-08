
/* APEX PREPRATION ACADEMY | KUMAR ANKUR SIR
   Student portal: Email/Password auth, Firestore student profile,
   dashboard, course catalogue, demo mock tests, local results, profile, admin panel.
*/
"use strict";

const firebaseConfig = {
  apiKey: "AIzaSyAq8t5ggyhLIwIxSwbBezXJ_KW-h2OLvm8",
  authDomain: "apex-prepration-academy.firebaseapp.com",
  projectId: "apex-prepration-academy",
  storageBucket: "apex-prepration-academy.firebasestorage.app",
  messagingSenderId: "597588157460",
  appId: "1:597588157460:web:455442567336f36faab301",
  measurementId: "G-H2D097ZX8V"
};

/* Firebase is initialized only once. */
if (!window.firebase) {
  const appElement = document.querySelector("#app");
  if (appElement) {
    appElement.innerHTML =
      '<section class="card"><h2>Firebase लोड नहीं हुआ</h2><p>Internet connection जाँचें और पेज refresh करें।</p></section>';
  }
  throw new Error("Firebase SDK unavailable");
}

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.firestore();

const $ = (selector) => document.querySelector(selector);
const STORE_KEY = "apex_student_portal_v2";

const seed = {
  tab: "home",
  results: [],
  extraCourses: [],
  courses: [
    ["Railway GK + GS Foundation", "All Railway Exams", "बेसिक से एडवांस GK और GS", 0],
    ["RRB ALP Complete Batch", "RRB ALP", "Physics, Maths, Reasoning और Technical", 999],
    ["RRB NTPC Preparation", "RRB NTPC", "CBT की सम्पूर्ण तैयारी", 799],
    ["Group D Practice Course", "Railway Group D", "GK, Science, Maths और Reasoning", 499],
    ["Current Affairs Monthly", "All Exams", "मासिक करंट अफेयर्स", 199],
    ["Basic Science Notes", "All Exams", "Physics, Chemistry और Biology", 0]
  ],
  questions: [
    ["भारतीय संविधान कब लागू हुआ?", ["15 अगस्त 1947", "26 जनवरी 1950", "26 नवंबर 1949", "2 अक्टूबर 1950"], 1],
    ["भारत की पहली passenger train किन स्थानों के बीच चली?", ["दिल्ली–आगरा", "मुंबई–ठाणे", "हावड़ा–पटना", "चेन्नई–मैसूर"], 1],
    ["बल की SI इकाई क्या है?", ["जूल", "वाट", "न्यूटन", "पास्कल"], 2],
    ["रक्त को पंप कौन करता है?", ["फेफड़े", "हृदय", "यकृत", "गुर्दे"], 1],
    ["सौरमंडल का सबसे बड़ा ग्रह कौन-सा है?", ["पृथ्वी", "मंगल", "शनि", "बृहस्पति"], 3]
  ]
};

let stored = {};
try {
  stored = JSON.parse(localStorage.getItem(STORE_KEY) || "{}") || {};
} catch (_) {
  stored = {};
}

const state = {
  ...seed,
  ...stored,
  user: null,
  courses: Array.isArray(stored.courses) ? stored.courses : seed.courses,
  extraCourses: Array.isArray(stored.extraCourses) ? stored.extraCourses : [],
  results: Array.isArray(stored.results) ? stored.results : [],
  questions: seed.questions
};

let busy = false;
let isAdmin = false;
let registrationInProgress = false;
let authReady = false;
let activeQuiz = null;
let quizTimer = null;

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

function persist() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify({
      tab: state.tab,
      results: state.results,
      courses: state.courses,
      extraCourses: state.extraCourses
    }));
  } catch (error) {
    console.warn("Local save failed:", error);
  }
}

function showToast(message) {
  const toast = $("#toast");
  if (!toast) {
    console.log(message);
    return;
  }
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timeout);
  showToast.timeout = setTimeout(() => toast.classList.remove("show"), 3600);
}

function allCourses() {
  return [...state.courses, ...state.extraCourses];
}

function setPageTop() {
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function navigate(tab) {
  state.tab = tab;
  persist();
  render();
  setPageTop();
}

function render() {
  const loggedIn = Boolean(state.user);
  const header = $("#appHeader");
  const nav = $("#nav");

  if (header) header.hidden = !loggedIn;
  if (nav) nav.hidden = !loggedIn;

  document.querySelectorAll("[data-tab]").forEach((button) => {
    button.classList.toggle("active", button.dataset.tab === state.tab);
    button.onclick = () => navigate(button.dataset.tab);
  });

  if (!loggedIn) {
    renderLogin();
    return;
  }

  const pages = {
    home: renderDashboard,
    courses: renderCourses,
    tests: renderTests,
    results: renderResults,
    profile: renderProfile,
    admin: renderAdmin
  };

  (pages[state.tab] || renderDashboard)();
}

function renderLogin() {
  const app = $("#app");
  if (!app) return;

  app.innerHTML = `
    <section class="login-brand">
      <img class="login-logo" src="./apex-logo.png.png" alt="APEX Academy logo"
           onerror="this.hidden=true">
      <div class="login-brand-copy">
        <span class="eyebrow light">LEARN • PREPARE • SUCCESS</span>
        <h1>APEX PREPRATION ACADEMY</h1>
        <p class="teacher-name">KUMAR ANKUR SIR</p>
        <p>आपकी सफलता की तैयारी यहाँ से शुरू होती है।</p>
      </div>
    </section>

    <section class="auth-card">
      <div class="auth-heading">
        <span class="eyebrow">STUDENT PORTAL</span>
        <h2 id="authTitle">Student Login</h2>
        <p id="authDescription">अपने अकाउंट से लॉगिन करके पढ़ाई शुरू करें।</p>
      </div>

      <form id="loginForm" novalidate>
        <label for="loginEmail">Email ID</label>
        <input id="loginEmail" type="email" autocomplete="username"
               placeholder="अपना Email लिखें" required>
        <label for="loginPassword">Password</label>
        <input id="loginPassword" type="password" autocomplete="current-password"
               placeholder="अपना Password लिखें" required>
        <button class="primary auth-submit" id="loginBtn" type="submit">Login करें</button>
        <p class="auth-switch">नया विद्यार्थी हैं? <a href="#" id="showRegister">Registration करें</a></p>
        <p class="auth-switch"><a href="#" id="forgotPassword">Password भूल गए?</a></p>
      </form>

      <form id="registerForm" hidden novalidate>
        <label for="regName">विद्यार्थी का पूरा नाम *</label>
        <input id="regName" autocomplete="name" placeholder="अपना पूरा नाम" required>
        <label for="regMobile">मोबाइल नंबर *</label>
        <input id="regMobile" type="tel" inputmode="numeric" maxlength="10"
               autocomplete="tel" placeholder="10 अंकों का मोबाइल नंबर" required>
        <label for="regEmail">Email ID *</label>
        <input id="regEmail" type="email" autocomplete="email"
               placeholder="अपना Email लिखें" required>
        <label for="regState">राज्य *</label>
        <input id="regState" placeholder="अपना राज्य लिखें" required>
        <label for="regExam">परीक्षा का नाम *</label>
        <select id="regExam" required>
          <option value="">परीक्षा चुनें</option>
          <option>RRB ALP</option><option>RRB NTPC</option>
          <option>Railway Group D</option><option>RRB Technician</option>
          <option>RPF Constable</option><option>Other State Exams</option>
          <option>Other Exams</option>
        </select>
        <label for="regPassword">Password *</label>
        <input id="regPassword" type="password" autocomplete="new-password"
               placeholder="कम से कम 6 अक्षर" required>
        <label for="regConfirm">Confirm Password *</label>
        <input id="regConfirm" type="password" autocomplete="new-password"
               placeholder="Password दोबारा लिखें" required>

        <button class="primary auth-submit" id="registerBtn" type="submit">Registration करें</button>
        <p class="auth-switch">पहले से अकाउंट है? <a href="#" id="showLogin">Login करें</a></p>
      </form>

      <p class="secure-note">सुरक्षित विद्यार्थी अकाउंट • APEX PREPRATION ACADEMY</p>
    </section>
  `;

  $("#loginForm").addEventListener("submit", (event) => {
    event.preventDefault();
    loginStudent();
  });

  $("#registerForm").addEventListener("submit", (event) => {
    event.preventDefault();
    registerStudent();
  });

  $("#showRegister").onclick = (event) => {
    event.preventDefault();
    $("#loginForm").hidden = true;
    $("#registerForm").hidden = false;
    $("#authTitle").textContent = "Student Registration";
    $("#authDescription").textContent = "अपनी सही जानकारी भरकर अकाउंट बनाएँ।";
  };

  $("#showLogin").onclick = (event) => {
    event.preventDefault();
    $("#registerForm").hidden = true;
    $("#loginForm").hidden = false;
    $("#authTitle").textContent = "Student Login";
    $("#authDescription").textContent = "अपने अकाउंट से लॉगिन करके पढ़ाई शुरू करें।";
  };

  $("#forgotPassword").onclick = resetPassword;
}

function setButtonLoading(buttonId, loadingText, normalText) {
  const button = $("#" + buttonId);
  if (button) {
    button.disabled = true;
    button.textContent = loadingText;
  }
}

function resetButton(buttonId, normalText) {
  const button = $("#" + buttonId);
  if (button) {
    button.disabled = false;
    button.textContent = normalText;
  }
}

async function registerStudent() {
  if (busy) return;

  const name = $("#regName").value.trim();
  const mobile = $("#regMobile").value.trim();
  const email = $("#regEmail").value.trim().toLowerCase();
  const studentState = $("#regState").value.trim();
  const exam = $("#regExam").value;
  const password = $("#regPassword").value;
  const confirmPassword = $("#regConfirm").value;

  if (!name || !mobile || !email || !studentState || !exam || !password || !confirmPassword) {
    showToast("सभी जरूरी जानकारी भरें।");
    return;
  }

  if (!/^[0-9]{10}$/.test(mobile)) {
    showToast("सही 10 अंकों का मोबाइल नंबर भरें।");
    return;
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showToast("सही Email ID भरें।");
    return;
  }

  if (password.length < 6) {
    showToast("Password कम से कम 6 अक्षर का होना चाहिए।");
    return;
  }

  if (password !== confirmPassword) {
    showToast("दोनों Password एक जैसे नहीं हैं।");
    return;
  }

  busy = true;
  registrationInProgress = true;
  setButtonLoading("registerBtn", "Account बनाया जा रहा है...", "Registration करें");

  let createdUser = null;

  try {
    const credential = await auth.createUserWithEmailAndPassword(email, password);
    createdUser = credential.user;

    const studentRecord = {
      uid: createdUser.uid,
      name,
      mobile,
      email,
      state: studentState,
      exam,
      role: "student",
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    await db.collection("students").doc(createdUser.uid).set(studentRecord);

    state.user = {
      uid: createdUser.uid,
      name,
      mobile,
      email,
      state: studentState,
      exam
    };

    isAdmin = false;
    state.tab = "home";
    persist();
    render();
    showToast("Registration सफल हुआ! आपका Dashboard खुल गया है।");

  } catch (error) {
    console.error("Registration error:", error);

    if (createdUser && auth.currentUser) {
      try {
        await auth.signOut();
      } catch (signOutError) {
        console.error(signOutError);
      }
    }

    showToast(firebaseErrorMessage(error));

  } finally {
    registrationInProgress = false;
    busy = false;
    resetButton("registerBtn", "Registration करें");
  }
}
async function loginStudent() {
  if (busy) return;

  const email = $("#loginEmail").value.trim().toLowerCase();
  const password = $("#loginPassword").value;

  if (!email || !password) {
    showToast("Email और Password भरें।");
    return;
  }

  busy = true;
  setButtonLoading("loginBtn", "Login हो रहा है...", "Login करें");

  try {
    const credential = await auth.signInWithEmailAndPassword(email, password);
    const firebaseUser = credential.user;

    const adminSnapshot = await db.collection("admins")
      .doc(firebaseUser.uid).get();

    const studentSnapshot = await db.collection("students")
      .doc(firebaseUser.uid).get();

    isAdmin = adminSnapshot.exists;

    if (!studentSnapshot.exists && !isAdmin) {
      await auth.signOut();
      state.user = null;
      isAdmin = false;
      authReady = true;
      render();
      showToast("Student profile नहीं मिला। Registration करें।");
      return;
    }

    const data = studentSnapshot.exists
      ? (studentSnapshot.data() || {})
      : {};

    state.user = {
      uid: firebaseUser.uid,
      name: data.name || (isAdmin ? "KUMAR ANKUR SIR" : "Student"),
      mobile: data.mobile || "",
      email: data.email || firebaseUser.email || "",
      state: data.state || "",
      exam: data.exam || ""
    };

    state.tab = "home";
    authReady = true;

    render();
    showToast("Login सफल हुआ!");

  } catch (error) {
    console.error("Login error:", error);
    showToast(firebaseErrorMessage(error));

  } finally {
    busy = false;
    resetButton("loginBtn", "Login करें");
  }
}


async function resetPassword(event) {
  event.preventDefault();

  const email = $("#loginEmail").value.trim().toLowerCase();

  if (!email) {
    showToast("पहले अपना Email ID भरें।");
    return;
  }

  try {
    await auth.sendPasswordResetEmail(email);
    showToast("Password reset link आपके Email पर भेज दिया गया है।");
  } catch (error) {
    console.error(error);
    showToast(firebaseErrorMessage(error));
  }
}

function firebaseErrorMessage(error) {
  const messages = {
    "auth/email-already-in-use": "इस Email से अकाउंट पहले से बना है। Login करें या Password reset करें।",
    "auth/invalid-email": "Email ID सही नहीं है।",
    "auth/weak-password": "Password कम से कम 6 अक्षर का रखें।",
    "auth/user-not-found": "इस Email से अकाउंट नहीं मिला।",
    "auth/wrong-password": "Password गलत है।",
    "auth/invalid-credential": "Email या Password गलत है।",
    "auth/network-request-failed": "Internet connection जाँचें।",
    "auth/too-many-requests": "बहुत बार कोशिश हुई है। थोड़ी देर बाद प्रयास करें।",
    "permission-denied": "Firestore अनुमति नहीं मिली। Security Rules जाँचें।",
    "unavailable": "Firebase सेवा अभी उपलब्ध नहीं है। थोड़ी देर बाद प्रयास करें।"
  };

  return messages[error.code] ||
    ("समस्या: " + (error.message || error.code || "अज्ञात त्रुटि"));
}

/* Admin account may exist without a students/{uid} document.
   Check admins/{uid} first, then allow the admin to enter the portal. */
auth.onAuthStateChanged(async (firebaseUser) => {
  if (registrationInProgress) return;

  if (!firebaseUser) {
    state.user = null;
    isAdmin = false;
    state.tab = "home";
    authReady = true;
    render();
    return;
  }

  try {
    const adminSnapshot = await db.collection("admins").doc(firebaseUser.uid).get();
    isAdmin = adminSnapshot.exists;

    const studentSnapshot = await db.collection("students").doc(firebaseUser.uid).get();

    if (!studentSnapshot.exists && !isAdmin) {
      state.user = null;
      await auth.signOut();
      authReady = true;
      render();
      showToast("Student profile नहीं मिला। Registration करें।");
      return;
    }

    const data = studentSnapshot.exists ? (studentSnapshot.data() || {}) : {};

    state.user = {
      uid: firebaseUser.uid,
      name: data.name || (isAdmin ? "KUMAR ANKUR SIR" : "Student"),
      mobile: data.mobile || "",
      email: data.email || firebaseUser.email || "",
      state: data.state || "",
      exam: data.exam || ""
    };

    state.tab = "home";
    authReady = true;
    render();

  } catch (error) {
    console.error("Auth profile error:", error);
    state.user = null;
    isAdmin = false;
    authReady = true;
    render();
    showToast(firebaseErrorMessage(error));
  }
});


function renderHeader() {
  return `
    <header style="background:#092b63;color:white;padding:14px;border-radius:0 0 16px 16px;">
      <div style="display:flex;align-items:center;gap:12px;">
        <img src="./apex-logo.png.png"
             alt="Academy Logo"
             style="width:55px;height:55px;object-fit:contain;background:white;border-radius:50%;padding:4px;"
             onerror="this.hidden=true">
        <div style="flex:1;">
          <h3 style="margin:0;font-size:17px;">APEX PREPRATION ACADEMY</h3>
          <p style="margin:5px 0 0;font-size:13px;">KUMAR ANKUR SIR</p>
        </div>
        <img src="./teacher_photo.png.png"
             alt="Kumar Ankur Sir"
             style="width:55px;height:55px;object-fit:cover;border-radius:50%;border:2px solid white;"
             onerror="this.hidden=true">
      </div>
    </header>
  `;
}


function renderBottomNav() {
  return "";
}

function renderDashboard() {
  const user = state.user || {};

  $("#app").innerHTML = `
    <div class="app-shell">
      <main class="page-content">
        <section class="welcome-card">
          <p class="eyebrow">APEX PREPRATION ACADEMY</p>
          <h2>नमस्ते, ${escapeHTML(user.name || "Student")}!</h2>
          <p>आपके Learning Dashboard में आपका स्वागत है।</p>
        </section>

        <section class="stats-grid">
          <div class="stat-card">
            <span>Courses</span>
            <strong>06</strong>
          </div>
          <div class="stat-card">
            <span>Mock Tests</span>
            <strong>25+</strong>
          </div>
          <div class="stat-card">
            <span>Results</span>
            <strong>${state.results.length}</strong>
          </div>
        </section>

        <section class="card">
          <h3>आपका Dashboard</h3>
          <div class="dash-actions">
            <button class="dash-action" data-go="courses">📚 Courses</button>
            <button class="dash-action" data-go="tests">📝 Mock Tests</button>
            <button class="dash-action" data-go="results">📊 My Results</button>
            <button class="dash-action" data-go="profile">👤 My Profile</button>
          </div>
        </section>

        ${isAdmin ? `
          <section class="card admin-shortcut">
            <h3>Admin Control Panel</h3>
            <p>विद्यार्थियों का प्रबंधन करें।</p>
            <button type="button" class="primary" id="openAdmin">
              Open Admin Panel
            </button>
          </section>
        ` : ""}

        <section class="card">
          <h3>आपकी तैयारी</h3>
          <p>अपनी परीक्षा चुनें और नियमित अभ्यास करें।</p>
          <p class="muted">KUMAR ANKUR SIR</p>
        </section>

        <button class="logout-btn" id="logoutBtn">Logout</button>
      </main>
    </div>
  `;

  document.querySelectorAll("[data-go]").forEach(button => {
    button.onclick = () => navigate(button.dataset.go);
  });

  const adminButton = $("#openAdmin");
  if (adminButton) {
    adminButton.onclick = () => navigate("admin");
  }

  const logoutButton = $("#logoutBtn");
  if (logoutButton) logoutButton.onclick = logoutStudent;
}

function renderCourses() {
  const courses = [
    { name: "RRB ALP", detail: "Railway Assistant Loco Pilot तैयारी" },
    { name: "RRB NTPC", detail: "NTPC परीक्षा की तैयारी" },
    { name: "Railway Group D", detail: "Group D परीक्षा की तैयारी" },
    { name: "RRB Technician", detail: "Technician परीक्षा की तैयारी" },
    { name: "RPF Constable", detail: "RPF परीक्षा की तैयारी" },
    { name: "Other Exams", detail: "अन्य प्रतियोगी परीक्षाएँ" }
  ];

  $("#app").innerHTML = `
    <div class="app-shell">
      ${renderHeader()}
      <main class="page-content">
        <button class="back-btn" id="backHome">← Dashboard</button>
        <h2>Our Courses</h2>
        <p class="muted">APEX PREPRATION ACADEMY</p>

        <div class="course-list">
          ${courses.map((course, index) => `
            <section class="card course-card">
              <div class="course-number">${index + 1}</div>
              <div>
                <h3>${escapeHTML(course.name)}</h3>
                <p>${escapeHTML(course.detail)}</p>
                <span class="muted">Course content जल्द उपलब्ध होगा।</span>
              </div>
            </section>
          `).join("")}
        </div>
      </main>
      ${renderBottomNav()}
    </div>
  `;

  $("#backHome").onclick = () => navigate("home");
}

function renderTests() {
  const tests = [
    { name: "Railway GK/GS Practice Test", exam: "RRB ALP", questions: 25 },
    { name: "Railway General Science Test", exam: "RRB NTPC", questions: 25 },
    { name: "Railway Group D Mock Test", exam: "Railway Group D", questions: 25 },
    { name: "Technician Practice Test", exam: "RRB Technician", questions: 25 },
    { name: "RPF Constable Practice Test", exam: "RPF Constable", questions: 25 }
  ];

  $("#app").innerHTML = `
    <div class="app-shell">
      ${renderHeader()}
      <main class="page-content">
        <button class="back-btn" id="backHome">← Dashboard</button>
        <h2>Mock Tests</h2>
        <p class="muted">अपनी परीक्षा के अनुसार टेस्ट चुनें।</p>

        ${tests.map((test, index) => `
          <section class="card test-card">
            <div>
              <h3>${escapeHTML(test.name)}</h3>
              <p>${escapeHTML(test.exam)} · ${test.questions} Questions</p>
            </div>
            <button class="primary start-test" data-test="${index}">
              Start Test
            </button>
          </section>
        `).join("")}

        <p class="notice">
          यह अभ्यास अनुभाग है। उपलब्ध टेस्ट सामग्री समय-समय पर अपडेट होगी।
        </p>
      </main>
      ${renderBottomNav()}
    </div>
  `;

  $("#backHome").onclick = () => navigate("home");

  document.querySelectorAll(".start-test").forEach(button => {
    button.onclick = () => {
      showToast("Test questions जल्द जोड़े जाएंगे।");
    };
  });
}

function drawQuiz() {
  const quiz = state.activeQuiz;
  if (!quiz) {
    navigate("tests");
    return;
  }

  const question = quiz.questions[quiz.current];

  $("#app").innerHTML = `
    <div class="app-shell">
      ${renderHeader()}
      <main class="page-content">
        <section class="card">
          <div class="quiz-top">
            <span>Question ${quiz.current + 1} / ${quiz.questions.length}</span>
            <span id="quizTimer">10:00</span>
          </div>
          <div class="progress-track">
            <div class="progress-fill" style="width:${((quiz.current + 1) / quiz.questions.length) * 100}%"></div>
          </div>
          <h3>${escapeHTML(question.question)}</h3>
          <div class="option-list">
            ${question.options.map((option, index) => `
              <button class="option-btn ${quiz.answers[quiz.current] === index ? "selected" : ""}" data-option="${index}">
                ${String.fromCharCode(65 + index)}. ${escapeHTML(option)}
              </button>
            `).join("")}
          </div>
          <div class="quiz-controls">
            <button class="secondary" id="prevQuestion" ${quiz.current === 0 ? "disabled" : ""}>Previous</button>
            <button class="primary" id="nextQuestion">
              ${quiz.current === quiz.questions.length - 1 ? "Submit Test" : "Next"}
            </button>
          </div>
        </section>
      </main>
    </div>
  `;

  document.querySelectorAll("[data-option]").forEach(button => {
    button.onclick = () => {
      quiz.answers[quiz.current] = Number(button.dataset.option);
      drawQuiz();
    };
  });

  $("#prevQuestion").onclick = () => {
    if (quiz.current > 0) {
      quiz.current--;
      drawQuiz();
    }
  };

  $("#nextQuestion").onclick = () => {
    if (quiz.current < quiz.questions.length - 1) {
      quiz.current++;
      drawQuiz();
    } else {
      finishQuiz();
    }
  };
}

function finishQuiz() {
  const quiz = state.activeQuiz;
  if (!quiz) return;

  const total = quiz.questions.length;
  let correct = 0;

  quiz.questions.forEach((question, index) => {
    if (quiz.answers[index] === question.answer) correct++;
  });

  const attempted = quiz.answers.filter(answer => answer !== undefined).length;
  const score = Math.round((correct / total) * 100);

  const result = {
    id: Date.now(),
    title: quiz.title || "Practice Test",
    total,
    attempted,
    correct,
    score,
    date: new Date().toLocaleDateString("en-IN")
  };

  state.results.unshift(result);
  state.activeQuiz = null;

  try {
    localStorage.setItem("apexResults", JSON.stringify(state.results));
  } catch (error) {
    console.error("Result save error:", error);
  }

  renderResult(result);
}

function renderResult(result) {
  $("#app").innerHTML = `
    <div class="app-shell">
      ${renderHeader()}
      <main class="page-content">
        <section class="card result-card">
          <h2>Test Completed!</h2>
          <p>आपका टेस्ट पूरा हो गया है।</p>
          <div class="result-score">${result.score}%</div>
          <div class="result-details">
            <p>Total Questions: <strong>${result.total}</strong></p>
            <p>Attempted: <strong>${result.attempted}</strong></p>
            <p>Correct: <strong>${result.correct}</strong></p>
          </div>
          <button class="primary" id="resultHome">Dashboard पर जाएँ</button>
          <button class="secondary" id="resultHistory">My Results</button>
        </section>
      </main>
    </div>
  `;

  $("#resultHome").onclick = () => navigate("home");
  $("#resultHistory").onclick = () => navigate("results");
}

function renderResults() {
  $("#app").innerHTML = `
    <div class="app-shell">
      ${renderHeader()}
      <main class="page-content">
        <button class="back-btn" id="backHome">← Dashboard</button>
        <h2>My Results</h2>

        ${state.results.length ? state.results.map(result => `
          <section class="card result-item">
            <h3>${escapeHTML(result.title || "Practice Test")}</h3>
            <p>Date: ${escapeHTML(result.date || "")}</p>
            <p>Score: <strong>${Number(result.score) || 0}%</strong></p>
            <p>Correct: ${Number(result.correct) || 0} / ${Number(result.total) || 0}</p>
          </section>
        `).join("") : `
          <section class="card">
            <p>अभी कोई टेस्ट रिजल्ट उपलब्ध नहीं है।</p>
          </section>
        `}
      </main>
      ${renderBottomNav()}
    </div>
  `;

  $("#backHome").onclick = () => navigate("home");
}

function renderProfile() {
  const user = state.user || {};

  $("#app").innerHTML = `
    <div class="app-shell">
      ${renderHeader()}
      <main class="page-content">
        <button class="back-btn" id="backHome">← Dashboard</button>
        <section class="card profile-card">
          <h2>My Profile</h2>
          <div class="profile-avatar">👤</div>
          <h3>${escapeHTML(user.name || "")}</h3>
          <span class="role-badge">${isAdmin ? "ADMIN" : "STUDENT"}</span>
          <div class="profile-details">
            <p><strong>Mobile:</strong> ${escapeHTML(user.mobile || "Not added")}</p>
            <p><strong>Email:</strong> ${escapeHTML(user.email || "")}</p>
            <p><strong>State:</strong> ${escapeHTML(user.state || "Not added")}</p>
            <p><strong>Exam:</strong> ${escapeHTML(user.exam || "Not selected")}</p>
          </div>
        </section>
        <button class="logout-btn" id="logoutBtn">Logout</button>
      </main>
      ${renderBottomNav()}
    </div>
  `;

  $("#backHome").onclick = () => navigate("home");
  $("#logoutBtn").onclick = logoutStudent;
}

async function renderAdmin() {
  if (!isAdmin) {
    showToast("आपको Admin Panel की अनुमति नहीं है।");
    navigate("home");
    return;
  }

  $("#app").innerHTML = `
    <div class="app-shell">
      ${renderHeader()}
      <main class="page-content">
        <button class="back-btn" id="adminBack">← Dashboard</button>
        <h2>Admin Control Panel</h2>
        <p class="muted">APEX PREPRATION ACADEMY</p>

        <section class="card">
          <h3>Registered Students</h3>
          <div class="admin-count" id="studentCount">Loading...</div>
          <button class="primary" id="refreshStudents">Refresh Students</button>
        </section>

        <div id="studentList">
          <section class="card">विद्यार्थियों की जानकारी लोड हो रही है...</section>
        </div>
      </main>
    </div>
  `;

  $("#adminBack").onclick = () => navigate("home");

  async function loadStudents() {
    const list = $("#studentList");
    const count = $("#studentCount");

    if (!list || !count) return;

    list.innerHTML = `<section class="card">Loading students...</section>`;

    try {
      const snapshot = await db.collection("students").get();
      count.textContent = snapshot.size;

      if (snapshot.empty) {
        list.innerHTML = `<section class="card">अभी कोई विद्यार्थी Registered नहीं है।</section>`;
        return;
      }

      list.innerHTML = "";

      snapshot.forEach(doc => {
        const student = doc.data() || {};
        const card = document.createElement("section");
        card.className = "card student-admin-card";

        card.innerHTML = `
          <h3>${escapeHTML(student.name || "Student")}</h3>
          <p><strong>Mobile:</strong> ${escapeHTML(student.mobile || "-")}</p>
          <p><strong>Email:</strong> ${escapeHTML(student.email || "-")}</p>
          <p><strong>Exam:</strong> ${escapeHTML(student.exam || "-")}</p>
          <p><strong>State:</strong> ${escapeHTML(student.state || "-")}</p>
        `;

        list.appendChild(card);
      });

    } catch (error) {
      console.error("Admin students error:", error);
      count.textContent = "—";
      list.innerHTML = `
        <section class="card error-card">
          <h3>Students लोड नहीं हो पाए</h3>
          <p>${escapeHTML(firebaseErrorMessage(error))}</p>
          <p>Firestore Rules और Admin UID जाँचें।</p>
        </section>
      `;
    }
  }

  $("#refreshStudents").onclick = loadStudents;
  await loadStudents();
}

async function logoutStudent() {
  try {
    await auth.signOut();
    state.user = null;
    state.activeQuiz = null;
    isAdmin = false;
    state.tab = "home";
    render();
  } catch (error) {
    showToast(firebaseErrorMessage(error));
  }
}

/* Initial application startup */
document.addEventListener("DOMContentLoaded", () => {
  if (!authReady) {
    const appElement = $("#app");
    if (appElement) {
      appElement.innerHTML = `
        <div class="loading-screen">
          <h2>APEX PREPRATION ACADEMY</h2>
          <p>Loading student portal...</p>
        </div>
      `;
    }
  } else {
    render();
  }
});

/* Register service worker for PWA */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js")
      .catch(error => console.log("Service Worker Error:", error));
  });
}
