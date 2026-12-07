/* APEX PREPRATION ACADEMY | KUMAR ANKUR SIR
   Student portal: Email/Password auth, Firestore student profile,
   dashboard, course catalogue, demo mock tests, local results, profile.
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

firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();
if (!window.firebase) {
  document.querySelector("#app").innerHTML =
    '<section class="card"><h2>Firebase लोड नहीं हुआ</h2><p>Internet connection जाँचें और पेज refresh करें।</p></section>';
  throw new Error("Firebase SDK unavailable");
}
if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);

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
try { stored = JSON.parse(localStorage.getItem(STORE_KEY) || "{}") || {}; } catch (_) {}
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
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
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
  if (!toast) return;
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
  $("#appHeader").hidden = !loggedIn;
  $("#nav").hidden = !loggedIn;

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
  $("#app").innerHTML = `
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
    showToast("सभी जरूरी जानकारी भरें।"); return;
  }
  if (!/^[0-9]{10}$/.test(mobile)) {
    showToast("सही 10 अंकों का मोबाइल नंबर भरें।"); return;
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showToast("सही Email ID भरें।"); return;
  }
  if (password.length < 6) {
    showToast("Password कम से कम 6 अक्षर का होना चाहिए।"); return;
  }
  if (password !== confirmPassword) {
    showToast("दोनों Password एक जैसे नहीं हैं।"); return;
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
      uid: createdUser.uid, name, mobile, email, state: studentState, exam
    };
    state.tab = "home";
    persist();
    render();
    showToast("Registration सफल हुआ! आपका Dashboard खुल गया है।");
  } catch (error) {
    console.error("Registration error:", error);
    if (createdUser && auth.currentUser) {
      try { await auth.signOut(); } catch (signOutError) { console.error(signOutError); }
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
    showToast("Email और Password भरें।"); return;
  }
  busy = true;
  setButtonLoading("loginBtn", "Login हो रहा है...", "Login करें");
  try {
    await auth.signInWithEmailAndPassword(email, password);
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
    showToast("पहले अपना Email ID भरें।"); return;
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
  return messages[error.code] || ("समस्या: " + (error.message || error.code || "अज्ञात त्रुटि"));
}

auth.onAuthStateChanged(async (firebaseUser) => {
  if (registrationInProgress) return;

  if (!firebaseUser) {
    state.user = null;
    state.tab = "home";
    authReady = true;
    render();
    return;
  }

  try {
    const snapshot = await db.collection("students").doc(firebaseUser.uid).get();
    if (!snapshot.exists) {
      state.user = null;
      await auth.signOut();
      render();
      showToast("इस अकाउंट की विद्यार्थी Profile नहीं मिली। Registration दोबारा जाँचें।");
      return;
    }
    const data = snapshot.data() || {};
     const adminDoc = await db.collection("admins").doc(firebaseUser.uid).get();
isAdmin = adminDoc.exists;
    state.user = {
      uid: firebaseUser.uid,
      name: data.name || "Student",
      mobile: data.mobile || "",
      email: data.email || firebaseUser.email || "",
      state: data.state || "",
      exam: data.exam || ""
    };
    state.tab = "home";
    authReady = true;
    render();
  } catch (error) {
    console.error("Profile load error:", error);
    showToast("Profile लोड नहीं हुई: " + (error.message || "कृपया दोबारा कोशिश करें।"));
    state.user = null;
    authReady = true;
    render();
  }
});

function renderDashboard() {
  const user = state.user;
  $("#app").innerHTML = `
    <section class="dash-hero">
      <div class="dash-top">
        <div>
          <span class="eyebrow light">WELCOME TO</span>
          <h2>APEX PREPRATION ACADEMY</h2>
          <p>LEARN • PREPARE • SUCCESS</p>
        </div>
        <img class="dash-logo" src="./apex-logo.png.png" alt="Academy logo"
             onerror="this.hidden=true">
      </div>
      <div class="dash-teacher">
        <div>
          <span class="eyebrow light">YOUR MENTOR</span>
          <h1>KUMAR<br>ANKUR SIR</h1>
          <p>आपकी सफलता, हमारा लक्ष्य!</p>
        </div>
        <img src="./teacher_photo.png.png" alt="Kumar Ankur Sir"
             onerror="this.hidden=true">
      </div>
    </section>

    <section class="dash-welcome">
      <span class="eyebrow">STUDENT DASHBOARD</span>
      <h2>नमस्ते, ${escapeHTML(user.name)}! 👋</h2>
      <p>आज अपनी तैयारी को एक कदम आगे बढ़ाएँ।</p>
    </section>

    <section class="dash-stats">
      <div><strong>${allCourses().length}</strong><span>Courses</span></div>
      <div><strong>${state.results.length}</strong><span>Tests Given</span></div>
      <div><strong class="exam-stat">${escapeHTML(user.exam || "—")}</strong><span>Your Exam</span></div>
    </section>

    <h3 class="section-title">अपनी पढ़ाई शुरू करें</h3>
    <section class="dash-actions">
      <button class="dash-action" type="button" data-go="courses"><span>📚</span><b>My Courses</b><small>Study Material</small></button>
      <button class="dash-action" type="button" data-go="tests"><span>📝</span><b>Mock Tests</b><small>Practice Tests</small></button>
      <button class="dash-action" type="button" data-go="results"><span>🏆</span><b>My Results</b><small>Test Performance</small></button>
      <button class="dash-action" type="button" data-go="profile"><span>👤</span><b>My Profile</b><small>Student Details</small></button>
    </section>
    ${isAdmin ? `
  <section class="card admin-shortcut">
    <h3>Admin Control Panel</h3>
    <p>विद्यार्थियों का प्रबंधन करें</p>
    <button type="button" class="dash-action" id="openAdmin">
      Open Admin Panel
    </button>
  </section>
` : ""}

    <h3 class="section-title">अपनी परीक्षा चुनें</h3>
    <section class="dash-exams">
      ${["RRB ALP", "RRB NTPC", "Railway Group D", "RRB Technician", "RPF Constable", "Other Exams"]
        .map((exam) => `<button type="button" data-go="tests">🚆 ${exam}</button>`).join("")}
    </section>

    <footer class="dash-footer">
      <b>APEX PREPRATION ACADEMY</b>
      <p>Guided by KUMAR ANKUR SIR</p>
    </footer>
  `;
  $("#app").querySelectorAll("[data-go]").forEach((button) => {
    button.onclick = () => navigate(button.dataset.go);
  });
const adminButton = $("#openAdmin");
if (adminButton) {
  adminButton.onclick = () => navigate("admin");
}   
}

function renderCourses() {
  $("#app").innerHTML = `
    <div class="page-heading">
      <span class="eyebrow">LEARN WITH APEX</span>
      <h2>Courses & Study Material</h2>
      <p>Free और paid courses की सूची</p>
    </div>
    ${allCourses().map((course, index) => `
      <article class="card course-card">
        <div class="row"><b>${escapeHTML(course[0])}</b><span class="pill">${course[3] ? "PAID" : "FREE"}</span></div>
        <p class="muted">${escapeHTML(course[1])} • ${escapeHTML(course[2])}</p>
        <div class="row"><b>${course[3] ? "₹" + course[3] : "Free"}</b>
          <button type="button" class="soft" data-course="${index}">${course[3] ? "View Course" : "Open Course"}</button>
        </div>
      </article>
    `).join("")}
    <p class="notice">ध्यान दें: अभी यह course catalogue demo है। वास्तविक वीडियो, PDF और paid-course access अभी जोड़े नहीं गए हैं।</p>
  `;
  $("#app").querySelectorAll("[data-course]").forEach((button) => {
    button.onclick = () => openCourse(Number(button.dataset.course));
  });
}

function openCourse(index) {
  const course = allCourses()[index];
  if (!course) return;
  $("#app").innerHTML = `
    <section class="card course-detail">
      <span class="eyebrow">COURSE DETAILS</span>
      <h2>${escapeHTML(course[0])}</h2>
      <p class="muted">${escapeHTML(course[1])}</p>
      <h3>${course[3] ? "Course fee: ₹" + course[3] : "Free Course"}</h3>
      <p>इस course का वीडियो/PDF content अभी upload होना बाकी है।</p>
      <button type="button" class="soft" id="backCourses">← Back to Courses</button>
    </section>
  `;
  $("#backCourses").onclick = renderCourses;
}

function renderTests() {
  const exams = ["RRB ALP", "RRB NTPC", "Railway Group D", "RRB Technician", "RPF Constable", "Other Exams"];
  $("#app").innerHTML = `
    <div class="page-heading">
      <span class="eyebrow">PRACTICE ZONE</span>
      <h2>Online Mock Tests</h2>
      <p>अपनी तैयारी जाँचें</p>
    </div>
    ${exams.map((exam) => `
      <article class="card test-card">
        <div><b>${exam}</b><small>5 Questions • 5 Minutes • Demo Test</small></div>
        <button type="button" class="primary" data-start="${exam}">Start Test</button>
      </article>
    `).join("")}
    <p class="notice">अभी सभी परीक्षाओं में नमूना प्रश्नों का demo set इस्तेमाल होता है। अलग-अलग exam के असली question banks अभी उपलब्ध नहीं हैं।</p>
  `;
  $("#app").querySelectorAll("[data-start]").forEach((button) => {
    button.onclick = () => startQuiz(button.dataset.start);
  });
}

function startQuiz(exam) {
  clearInterval(quizTimer);
  activeQuiz = { exam, index: 0, answers: {}, secondsLeft: 300 };
  drawQuiz();
  quizTimer = setInterval(() => {
    if (!activeQuiz) return;
    activeQuiz.secondsLeft -= 1;
    const timer = $("#quizTimer");
    if (timer) timer.textContent = formatTime(activeQuiz.secondsLeft);
    if (activeQuiz.secondsLeft <= 0) submitQuiz();
  }, 1000);
}

function formatTime(seconds) {
  return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}

function drawQuiz() {
  if (!activeQuiz) return;
  const question = state.questions[activeQuiz.index];
  const index = activeQuiz.index;
  $("#app").innerHTML = `
    <div class="quiz-top"><b>${escapeHTML(activeQuiz.exam)}</b><b id="quizTimer">${formatTime(activeQuiz.secondsLeft)}</b></div>
    <div class="bar"><span style="width:${((index + 1) / state.questions.length) * 100}%"></span></div>
    <p class="muted">Question ${index + 1}/${state.questions.length}</p>
    <section class="card">
      <h2>${escapeHTML(question[0])}</h2>
      ${question[1].map((option, optionIndex) => `
        <button type="button" class="option ${activeQuiz.answers[index] === optionIndex ? "selected" : ""}"
                data-answer="${optionIndex}">
          ${"ABCD"[optionIndex]}. ${escapeHTML(option)}
        </button>
      `).join("")}
    </section>
    <div class="quiz-controls">
      <button type="button" class="soft" id="previousQuestion" ${index === 0 ? "disabled" : ""}>Previous</button>
      <button type="button" class="primary" id="nextQuestion">${index === state.questions.length - 1 ? "Submit Test" : "Next"}</button>
    </div>
  `;
  $("#app").querySelectorAll("[data-answer]").forEach((button) => {
    button.onclick = () => {
      activeQuiz.answers[index] = Number(button.dataset.answer);
      drawQuiz();
    };
  });
  $("#previousQuestion").onclick = () => {
    if (activeQuiz && activeQuiz.index > 0) {
      activeQuiz.index -= 1;
      drawQuiz();
    }
  };
  $("#nextQuestion").onclick = () => {
    if (!activeQuiz) return;
    if (activeQuiz.index === state.questions.length - 1) submitQuiz();
    else {
      activeQuiz.index += 1;
      drawQuiz();
    }
  };
}

function submitQuiz() {
  if (!activeQuiz) return;
  clearInterval(quizTimer);
  const score = state.questions.reduce((total, question, index) =>
    total + (activeQuiz.answers[index] === question[2] ? 1 : 0), 0);
  state.results.unshift({
    exam: activeQuiz.exam,
    score,
    total: state.questions.length,
    date: new Date().toLocaleString("hi-IN")
  });
  activeQuiz = null;
  persist();
  navigate("results");
  showToast("Test पूरा हुआ! आपका Result तैयार है।");
}

function renderResults() {
  $("#app").innerHTML = `
    <div class="page-heading"><span class="eyebrow">YOUR PERFORMANCE</span><h2>My Results</h2></div>
    ${state.results.length
      ? state.results.map((result) => `
        <article class="card result-card">
          <div><b>${escapeHTML(result.exam)}</b><small>${escapeHTML(result.date)}</small></div>
          <strong>${result.score}/${result.total}</strong>
        </article>
      `).join("")
      : `<div class="card empty-state"><span>🏆</span><h3>अभी कोई रिजल्ट नहीं</h3><p>Mock Test देकर शुरुआत करें।</p><button class="primary" id="goTests">Mock Test शुरू करें</button></div>`
    }
    <p class="notice">अभी results इसी browser/device में सेव होते हैं। दूसरे device पर sync नहीं होते।</p>
  `;
  const goTests = $("#goTests");
  if (goTests) goTests.onclick = () => navigate("tests");
}

function renderProfile() {
  const user = state.user;
  $("#app").innerHTML = `
    <div class="page-heading"><span class="eyebrow">STUDENT ACCOUNT</span><h2>My Profile</h2></div>
    <section class="card profile-card">
      <div class="profile-avatar">A</div>
      <h2>${escapeHTML(user.name)}</h2>
      <span class="pill">STUDENT</span>
      <div class="profile-details">
        <p><b>Mobile:</b><span>${escapeHTML(user.mobile)}</span></p>
        <p><b>Email:</b><span>${escapeHTML(user.email)}</span></p>
        <p><b>State:</b><span>${escapeHTML(user.state)}</span></p>
        <p><b>Exam:</b><span>${escapeHTML(user.exam)}</span></p>
      </div>
    </section>
    <section class="card"><button type="button" class="danger" id="logoutBtn">Logout</button></section>
  `;
  $("#logoutBtn").onclick = logoutStudent;
}
async function renderAdmin() {
  if (!isAdmin) {
    showToast("आपको Admin Panel की अनुमति नहीं है।");
    navigate("home");
    return;
  }

  $("#app").innerHTML = `
    <section class="page">
      <div class="page-header">
        <h2>Admin Control Panel</h2>
        <p>KUMAR ANKUR SIR</p>
      </div>

      <div class="card">
        <h3>Registered Students</h3>
        <p id="studentCount">विद्यार्थियों की जानकारी लोड हो रही है...</p>
        <button class="primary" id="refreshStudents">Refresh</button>
      </div>

      <div id="studentList"></div>
    </section>
  `;

  async function loadStudents() {
    const count = $("#studentCount");
    const list = $("#studentList");

    count.textContent = "लोड हो रहा है...";
    list.innerHTML = "";

    try {
      const snapshot = await db.collection("students").get();
      count.textContent = `कुल विद्यार्थी: ${snapshot.size}`;

      if (snapshot.empty) {
        list.innerHTML = "<p>अभी कोई विद्यार्थी पंजीकृत नहीं है।</p>";
        return;
      }

      snapshot.forEach(doc => {
        const s = doc.data() || {};
        const item = document.createElement("div");
        item.className = "card";
        item.innerHTML = `
          <h3>${escapeHTML(s.name || "नाम उपलब्ध नहीं")}</h3>
          <p>मोबाइल: ${escapeHTML(s.mobile || "—")}</p>
          <p>ईमेल: ${escapeHTML(s.email || "—")}</p>
          <p>परीक्षा: ${escapeHTML(s.exam || "—")}</p>
          <p>राज्य: ${escapeHTML(s.state || "—")}</p>
        `;
        list.appendChild(item);
      });
    } catch (error) {
      console.error(error);
      count.textContent = "विद्यार्थियों की जानकारी लोड नहीं हुई।";
      showToast("Admin permission या Firestore Rules जाँचें।");
    }
  }

  $("#refreshStudents").onclick = loadStudents;
  await loadStudents();
}
async function logoutStudent() {
  try {
    clearInterval(quizTimer);
    activeQuiz = null;
    await auth.signOut();
    state.user = null;
    state.tab = "home";
    render();
    showToast("Logout सफल हुआ।");
  } catch (error) {
    showToast(firebaseErrorMessage(error));
  }
}

document.addEventListener("DOMContentLoaded", () => {
  // Auth listener controls the first render; render a login shell immediately.
  render();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((error) => {
      console.warn("Service worker registration failed:", error);
    });
  });
}
