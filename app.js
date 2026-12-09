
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
let allowAuthSession = false;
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

  if (header) header.hidden = true;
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
<button class="primary auth-submit" id="loginBtn" type="button">Login करें</button>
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
});

$("#loginBtn").addEventListener("click", () => {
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
    allowAuthSession = true; 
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
  if (!allowAuthSession) {
    state.user = null;
    isAdmin = false;
    await auth.signOut();
    authReady = true;
    render();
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
    persist();
    render();
    showToast("Login सफल हुआ।");

  } catch (error) {
    console.error("Login error:", error);
    showToast(firebaseErrorMessage(error));

  } finally {
    busy = false;
    resetButton("loginBtn", "Login करें");
  }
}

async function resetPassword(event) {
  if (event) event.preventDefault();

  const email = $("#loginEmail")?.value.trim().toLowerCase();

  if (!email) {
    showToast("पहले Email ID भरें।");
    return;
  }

  try {
    await auth.sendPasswordResetEmail(email);
    showToast("Password reset link आपके Email पर भेज दिया गया है।");
  } catch (error) {
    showToast(firebaseErrorMessage(error));
  }
}

function firebaseErrorMessage(error) {
  const code = error?.code || "";

  const messages = {
    "auth/email-already-in-use": "यह Email पहले से रजिस्टर है।",
    "auth/invalid-email": "Email ID सही नहीं है।",
    "auth/weak-password": "Password मजबूत रखें और कम से कम 6 अक्षर लिखें।",
    "auth/user-not-found": "इस Email से कोई अकाउंट नहीं मिला।",
    "auth/wrong-password": "Password सही नहीं है।",
    "auth/invalid-credential": "Email या Password सही नहीं है।",
    "auth/too-many-requests": "कई बार कोशिश हुई है। कुछ समय बाद दोबारा प्रयास करें।",
    "permission-denied": "Firebase permission नहीं मिली। Firestore Rules जाँचें।"
  };

  return messages[code] || error?.message || "कुछ समस्या हुई। दोबारा प्रयास करें।";
}

function renderHeader() {
  return `
    <header class="dashboard-header">
      <div class="header-brand">
        <img src="./apex-logo.png.png" alt="APEX Logo"
             onerror="this.hidden=true">
        <div>
          <strong>APEX PREPRATION ACADEMY</strong>
          <small>KUMAR ANKUR SIR</small>
        </div>
      </div>
      <button class="icon-btn" type="button" id="profileShortcut" aria-label="Profile">👤</button>
    </header>
  `;
}

function renderBottomNav() {
  return "";
}

function renderDashboard() {
  const app = $("#app");
  const user = state.user || {};
  const firstName = (user.name || "Student").split(" ")[0];

  app.innerHTML = `
    ${renderHeader()}

    <section class="welcome-hero">
      <div class="welcome-copy">
        <span class="eyebrow light">WELCOME TO APEX</span>
        <h1>नमस्ते, ${escapeHTML(firstName)} 👋</h1>
        <p>आपकी सफलता की तैयारी अब और आसान।</p>
        <span class="goal-chip">${escapeHTML(user.exam || "Railway & Other Exams")}</span>
      </div>
      <img class="hero-teacher" src="./teacher_photo.png.png"
           alt="Kumar Ankur Sir" onerror="this.hidden=true">
    </section>

    <section class="quick-stats">
      <article class="stat-card">
        <span>📚</span><strong>${allCourses().length}</strong>
        <small>Courses</small>
      </article>
      <article class="stat-card">
        <span>📝</span><strong>${state.results.length}</strong>
        <small>Tests दिए</small>
      </article>
      <article class="stat-card">
        <span>🏆</span><strong>${state.results.length ? Math.max(...state.results.map(r => Number(r.percent) || 0)) + "%" : "—"}</strong>
        <small>Best Score</small>
      </article>
    </section>

    <section class="section-block">
      <div class="section-heading">
        <div><span class="eyebrow">EXPLORE</span><h2>हमारी Categories</h2></div>
      </div>
      <div class="category-grid">
        <button class="category-tile" data-category="New">
          <span>✨</span><strong>New</strong>
        </button>
        <button class="category-tile" data-category="SSC">
          <span>📘</span><strong>SSC</strong>
        </button>
        <button class="category-tile" data-category="Railway">
          <span>🚆</span><strong>Railway Exam</strong>
        </button>
        <button class="category-tile" data-category="Teaching">
          <span>🎓</span><strong>Teaching</strong>
        </button>
      </div>
    </section>

    <section class="promo-banner">
      <div>
        <span class="eyebrow light">APEX PREPRATION ACADEMY</span>
        <h2>मेहनत आपकी, मार्गदर्शन हमारा!</h2>
        <p>हर दिन बेहतर तैयारी की ओर एक कदम।</p>
        <button class="light-btn" data-go="courses">Courses देखें</button>
      </div>
    </section>

    <section class="announcement-card">
      <div class="announcement-icon">📢</div>
      <div>
        <strong>Latest Announcement</strong>
        <p>नए टेस्ट और स्टडी मटेरियल के अपडेट जल्द यहाँ मिलेंगे।</p>
      </div>
    </section>

    <section class="section-block">
      <div class="section-heading">
        <div><span class="eyebrow">LEARN WITH APEX</span><h2>Popular Courses</h2></div>
        <button class="text-btn" data-go="courses">View All</button>
      </div>
      <div class="course-preview-list">
        ${allCourses().slice(0, 3).map((course, index) => `
          <article class="course-preview">
            <div class="course-icon">${["📘", "🚆", "📝"][index % 3]}</div>
            <div class="course-preview-info">
              <strong>${escapeHTML(course[0])}</strong>
              <small>${escapeHTML(course[1])}</small>
              <p>${escapeHTML(course[2])}</p>
            </div>
            <span class="course-price">${Number(course[3]) === 0 ? "FREE" : "₹" + Number(course[3])}</span>
          </article>
        `).join("")}
      </div>
    </section>

    <section class="section-block">
      <div class="section-heading">
        <div><span class="eyebrow">STUDENT ZONE</span><h2>Quick Access</h2></div>
      </div>
      <div class="resource-grid">
        <button data-resource="Books & PDF"><span>📚</span><strong>Books & PDF</strong></button>
        <button data-resource="Video Classes"><span>🎥</span><strong>Video Classes</strong></button>
        <button data-resource="Doubt Support"><span>💬</span><strong>Doubt Support</strong></button>
        <button data-resource="My Orders"><span>🛍️</span><strong>My Orders</strong></button>
        <button data-resource="Rank Calculator"><span>📊</span><strong>Rank Calculator</strong></button>
        <button data-resource="Help & Support"><span>☎️</span><strong>Help & Support</strong></button>
      </div>
    </section>

    ${isAdmin ? `
      <section class="admin-shortcut">
        <div><strong>Admin Control Panel</strong><p>विद्यार्थियों और अकादमी को मैनेज करें।</p></div>
        <button class="primary" data-go="admin">Open Admin</button>
      </section>
    ` : ""}

    <footer class="app-footer">
      <strong>APEX PREPRATION ACADEMY</strong>
      <span>KUMAR ANKUR SIR</span>
      <small>Learn • Prepare • Success</small>
    </footer>
  `;

  $("#profileShortcut").onclick = () => navigate("profile");

  app.querySelectorAll("[data-go]").forEach(button => {
    button.onclick = () => navigate(button.dataset.go);
  });

  app.querySelectorAll("[data-category]").forEach(button => {
    button.onclick = () => {
      showToast(button.dataset.category + " category जल्द उपलब्ध होगी।");
    };
  });

  app.querySelectorAll("[data-resource]").forEach(button => {
    button.onclick = () => showToast(button.dataset.resource + " सुविधा अभी तैयार की जा रही है।");
  });
}

function renderCourses() {
  const app = $("#app");

  app.innerHTML = `
    ${renderHeader()}
    <section class="page-heading">
      <span class="eyebrow">APEX LEARNING</span>
      <h1>Courses & Batches</h1>
      <p>अपनी परीक्षा के अनुसार कोर्स चुनें।</p>
    </section>

    <div class="course-list">
      ${allCourses().map((course, index) => `
        <article class="course-card">
          <div class="course-card-top">
            <span class="course-icon">${index % 2 ? "🚆" : "📘"}</span>
            <span class="course-tag">${Number(course[3]) === 0 ? "FREE" : "COURSE"}</span>
          </div>
          <h3>${escapeHTML(course[0])}</h3>
          <p class="course-exam">${escapeHTML(course[1])}</p>
          <p>${escapeHTML(course[2])}</p>
          <div class="course-card-bottom">
            <strong>${Number(course[3]) === 0 ? "FREE" : "₹" + Number(course[3])}</strong>
            <button class="primary" data-course="${index}">View Details</button>
          </div>
        </article>
      `).join("")}
    </div>
  `;

  app.querySelectorAll("[data-course]").forEach(button => {
    button.onclick = () => {
      const course = allCourses()[Number(button.dataset.course)];
      showToast(course[0] + " की जानकारी जल्द उपलब्ध होगी।");
    };
  });
}

function renderTests() {
  const app = $("#app");

  app.innerHTML = `
    ${renderHeader()}
    <section class="page-heading">
      <span class="eyebrow">PRACTICE ZONE</span>
      <h1>Online Mock Tests</h1>
      <p>अपनी तैयारी जाँचने के लिए Demo Test दें।</p>
    </section>
    <article class="test-card">
      <div class="test-card-icon">📝</div>
      <div>
        <span class="course-tag">DEMO TEST</span>
        <h3>Railway GK + GS Practice Test</h3>
        <p>5 प्रश्न • अभ्यास टेस्ट</p>
        <button class="primary" id="startQuiz">Start Test</button>
      </div>
    </article>
    <p class="notice-text">यह अभी Demo Test है। वास्तविक परीक्षा के प्रश्न और समयबद्ध टेस्ट आगे जोड़े जाएँगे।</p>
  `;

  $("#startQuiz").onclick = startQuiz;
}

function startQuiz() {
  activeQuiz = {
    index: 0,
    answers: {},
    startedAt: Date.now()
  };
  renderQuiz();
}

function renderQuiz() {
  const app = $("#app");
  if (!activeQuiz) return;

  const question = state.questions[activeQuiz.index];
  const total = state.questions.length;

  app.innerHTML = `
    ${renderHeader()}
    <section class="quiz-top">
      <span class="eyebrow">RAILWAY GK + GS</span>
      <h2>Demo Practice Test</h2>
      <p>Question ${activeQuiz.index + 1} of ${total}</p>
      <div class="quiz-progress"><span style="width:${((activeQuiz.index + 1) / total) * 100}%"></span></div>
    </section>
    <article class="quiz-question">
      <h3>Q${activeQuiz.index + 1}. ${escapeHTML(question[0])}</h3>
      <div class="quiz-options">
        ${question[1].map((option, index) => `
          <button class="quiz-option ${activeQuiz.answers[activeQuiz.index] === index ? "selected" : ""}"
                  data-answer="${index}">
            <span>${["A", "B", "C", "D"][index]}</span>${escapeHTML(option)}
          </button>
        `).join("")}
      </div>
      <div class="quiz-actions">
        <button class="secondary" id="previousQuestion" ${activeQuiz.index === 0 ? "disabled" : ""}>Previous</button>
        <button class="primary" id="nextQuestion">${activeQuiz.index === total - 1 ? "Submit Test" : "Next"}</button>
      </div>
    </article>
  `;

  app.querySelectorAll("[data-answer]").forEach(button => {
    button.onclick = () => {
      activeQuiz.answers[activeQuiz.index] = Number(button.dataset.answer);
      renderQuiz();
    };
  });

  $("#previousQuestion").onclick = () => {
    if (activeQuiz.index > 0) {
      activeQuiz.index--;
      renderQuiz();
    }
  };

  $("#nextQuestion").onclick = () => {
    if (activeQuiz.index < total - 1) {
      activeQuiz.index++;
      renderQuiz();
    } else {
      finishQuiz();
    }
  };
}

function finishQuiz() {
  if (!activeQuiz) return;

  const total = state.questions.length;
  const correct = state.questions.reduce((sum, question, index) =>
    sum + (activeQuiz.answers[index] === question[2] ? 1 : 0), 0);

  const result = {
    id: Date.now(),
    title: "Railway GK + GS Demo Test",
    total,
    correct,
    wrong: Object.keys(activeQuiz.answers).length - correct,
    percent: Math.round((correct / total) * 100),
    date: new Date().toLocaleDateString("en-IN")
  };

  state.results.unshift(result);
  persist();
  activeQuiz = null;
  renderResults();
  showToast("Test पूरा हुआ। आपका Result सेव हो गया।");
}

function renderResults() {
  const app = $("#app");

  app.innerHTML = `
    ${renderHeader()}
    <section class="page-heading">
      <span class="eyebrow">PERFORMANCE</span>
      <h1>My Results</h1>
      <p>अपने दिए गए Demo Tests का रिकॉर्ड देखें।</p>
    </section>

    ${state.results.length ? `
      <div class="result-list">
        ${state.results.map(result => `
          <article class="result-card">
            <div>
              <strong>${escapeHTML(result.title)}</strong>
              <small>${escapeHTML(result.date)}</small>
            </div>
            <div class="result-score">${Number(result.percent)}%</div>
            <p>सही: ${Number(result.correct)} / ${Number(result.total)} | गलत: ${Number(result.wrong)}</p>
          </article>
        `).join("")}
      </div>
    ` : `
      <div class="empty-state">
        <span>🏆</span>
        <h3>अभी कोई Result नहीं है</h3>
        <p>अपना पहला Demo Test देकर यहाँ Result देखें।</p>
        <button class="primary" id="goTests">Test शुरू करें</button>
      </div>
    `}
  `;

  const goTests = $("#goTests");
  if (goTests) goTests.onclick = () => navigate("tests");
}

function renderProfile() {
  const app = $("#app");
  const user = state.user || {};

  const menuItems = [
    ["🛍️", "My Orders"],
    ["💬", "Doubt Support"],
    ["📚", "Books"],
    ["🎥", "Video Book"],
    ["📰", "Free PDF Magazine"],
    ["🏆", "Our Results"],
    ["📤", "Share Your Result"],
    ["📊", "Rank Calculator"],
    ["❓", "Help"],
    ["📖", "FAQ"],
    ["🔐", "Change Password"],
    ["☎️", "Contact Us"],
    ["ℹ️", "About Us"],
    ["🌙", "Dark Mode"]
  ];

  app.innerHTML = `
    ${renderHeader()}
    <section class="page-heading">
      <span class="eyebrow">MY ACCOUNT</span>
      <h1>Student Profile</h1>
    </section>

    <article class="profile-card">
      <div class="profile-avatar">${escapeHTML((user.name || "S").charAt(0).toUpperCase())}</div>
      <h2>${escapeHTML(user.name || "Student")}</h2>
      <p>${escapeHTML(user.email || "")}</p>
      <span class="course-tag">${escapeHTML(user.exam || "Student")}</span>
    </article>

    <section class="profile-details">
      <div><span>Mobile</span><strong>${escapeHTML(user.mobile || "—")}</strong></div>
      <div><span>State</span><strong>${escapeHTML(user.state || "—")}</strong></div>
      <div><span>Email</span><strong>${escapeHTML(user.email || "—")}</strong></div>
    </section>

    <section class="profile-menu">
      ${menuItems.map(item => `
        <button class="profile-menu-item" data-menu="${escapeHTML(item[1])}">
          <span>${item[0]}</span><strong>${escapeHTML(item[1])}</strong><span>›</span>
        </button>
      `).join("")}
    </section>

    ${isAdmin ? `
      <button class="primary full-width" id="openAdmin">Admin Control Panel</button>
    ` : ""}

    <button class="logout-btn full-width" id="logoutBtn">Logout</button>
  `;

  app.querySelectorAll("[data-menu]").forEach(button => {
    button.onclick = () => handleProfileMenu(button.dataset.menu);
  });

  $("#logoutBtn").onclick = logoutStudent;

  const adminButton = $("#openAdmin");
  if (adminButton) adminButton.onclick = () => navigate("admin");
}

function handleProfileMenu(menu) {
  if (menu === "Change Password") {
    resetPassword();
    return;
  }

  if (menu === "Dark Mode") {
    document.body.classList.toggle("dark-mode");
    showToast("Dark Mode बदला गया।");
    return;
  }

  if (menu === "Share Your Result") {
    const latest = state.results[0];
    const shareText = latest
      ? `मैंने APEX PREPRATION ACADEMY के Demo Test में ${latest.percent}% अंक प्राप्त किए।`
      : "मैं APEX PREPRATION ACADEMY में अपनी परीक्षा की तैयारी कर रहा/रही हूँ।";

    if (navigator.share) {
      navigator.share({ title: "APEX PREPRATION ACADEMY", text: shareText })
        .catch(() => {});
    } else if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareText)
        .then(() => showToast("Share text Copy हो गया।"))
        .catch(() => showToast(shareText));
    } else {
      showToast(shareText);
    }
    return;
  }

  if (menu === "Our Results") {
    showToast("अकादमी के परिणाम जल्द उपलब्ध होंगे।");
    return;
  }

  if (menu === "Contact Us") {
    showToast("Contact details जल्द जोड़ी जाएँगी।");
    return;
  }

  if (menu === "About Us") {
    showToast("APEX PREPRATION ACADEMY • KUMAR ANKUR SIR");
    return;
  }

  showToast(menu + " सुविधा अभी तैयार की जा रही है।");
}

async function logoutStudent() {
  try {
    await auth.signOut();
    state.user = null;
    isAdmin = false;
    state.tab = "home";
    authReady = true;
    render();
    showToast("आप Logout हो गए हैं।");
  } catch (error) {
    showToast(firebaseErrorMessage(error));
  }
}

function renderAdmin() {
  const app = $("#app");

  if (!isAdmin) {
    app.innerHTML = `
      <section class="empty-state">
        <h2>Access Denied</h2>
        <p>यह पेज केवल Admin के लिए है।</p>
        <button class="primary" id="backHome">Home पर जाएँ</button>
      </section>
    `;
    $("#backHome").onclick = () => navigate("home");
    return;
  }

  app.innerHTML = `
    ${renderHeader()}
    <section class="page-heading">
      <span class="eyebrow">ADMINISTRATION</span>
      <h1>Admin Control Panel</h1>
      <p>APEX PREPRATION ACADEMY</p>
    </section>

    <div class="admin-summary-grid">
      <article class="stat-card">
        <span>👨‍🎓</span><strong id="studentCount">—</strong><small>Total Students</small>
      </article>
      <article class="stat-card">
        <span>📚</span><strong>${allCourses().length}</strong><small>Courses</small>
      </article>
    </div>

    <section class="admin-card">
      <h3>Student Management</h3>
      <p>Firestore में registered विद्यार्थियों की सूची।</p>
      <button class="primary" id="loadStudents">विद्यार्थियों की सूची देखें</button>
      <div id="studentList" class="admin-student-list"></div>
    </section>

    <section class="admin-card">
      <h3>Academy Information</h3>
      <p>Course और batches की जानकारी फिलहाल Demo mode में है।</p>
      <button class="secondary" id="adminHome">Dashboard पर जाएँ</button>
    </section>
  `;

  $("#adminHome").onclick = () => navigate("home");

  $("#loadStudents").onclick = async () => {
    const list = $("#studentList");
    const count = $("#studentCount");
    list.innerHTML = "<p>Loading...</p>";

    try {
      const snapshot = await db.collection("students").get();
      count.textContent = snapshot.size;

      if (snapshot.empty) {
        list.innerHTML = "<p>अभी कोई विद्यार्थी नहीं है।</p>";
        return;
      }

      list.innerHTML = snapshot.docs.map(doc => {
        const student = doc.data() || {};
        return `
          <article class="admin-student-row">
            <strong>${escapeHTML(student.name || "Student")}</strong>
            <small>${escapeHTML(student.email || "")}</small>
            <small>${escapeHTML(student.mobile || "")}</small>
            <small>${escapeHTML(student.exam || "")}</small>
          </article>
        `;
      }).join("");

    } catch (error) {
      console.error(error);
      list.innerHTML = "<p>विद्यार्थियों की सूची लोड नहीं हुई। Firestore Rules जाँचें।</p>";
    }
  };
}

auth.onAuthStateChanged(async (firebaseUser) => {
  if (registrationInProgress) return;

  if (!firebaseUser) {
    state.user = null;
    isAdmin = false;
    authReady = true;
    render();
    return;
  }

  try {
    const adminSnapshot = await db.collection("admins")
      .doc(firebaseUser.uid).get();

    const studentSnapshot = await db.collection("students")
      .doc(firebaseUser.uid).get();

    isAdmin = adminSnapshot.exists;

    if (!studentSnapshot.exists && !isAdmin) {
      state.user = null;
      await auth.signOut();
      authReady = true;
      render();
      showToast("Student profile नहीं मिला।");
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

    authReady = true;
    render();

  } catch (error) {
    console.error("Auth state error:", error);
    state.user = null;
    isAdmin = false;
    authReady = true;
    render();
    showToast("Account जानकारी लोड नहीं हुई।");
  }
});

window.addEventListener("online", () => {
  showToast("Internet connection वापस आ गया है।");
});

window.addEventListener("offline", () => {
  showToast("Internet connection उपलब्ध नहीं है।");
});
/* APEX LOGO SIZE FIX */
header .logo,
.header-logo,
.app-logo,
.login-logo,
.brand-logo {
  width: 55px !important;
  height: 55px !important;
  max-width: 55px !important;
  object-fit: contain !important;
}

#app img {
  max-width: 100%;
}

.login-screen img,
.login-card img {
  width: 75px;
  height: 75px;
  object-fit: contain;
}
