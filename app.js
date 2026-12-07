/* APEX PREPRATION ACADEMY
   Complete Student App
   KUMAR ANKUR SIR
*/
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyAq8t5ggyhLIwIxSwbBezXJ_KW-h2OLvm8",
  authDomain: "apex-prepration-academy.firebaseapp.com",
  projectId: "apex-prepration-academy",
  storageBucket: "apex-prepration-academy.firebasestorage.app",
  messagingSenderId: "597588157460",
  appId: "1:597588157460:web:455442567336f36faab301",
  measurementId: "G-H2D097ZX8V"
};

if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);

const auth = firebase.auth();
const db = firebase.firestore();

const $ = s => document.querySelector(s);
const key = "apex_demo_v1";

const seed = {
  user: null,
  tab: "home",
  results: [],
  courses: [
    ["Railway GK + GS Foundation","All Railway Exams","बेसिक से एडवांस GK और GS",0],
    ["RRB ALP Complete Batch","RRB ALP","Physics, Maths, Reasoning और Technical",999],
    ["RRB NTPC Preparation","RRB NTPC","CBT की सम्पूर्ण तैयारी",799],
    ["Group D Practice Course","Railway Group D","GK, Science, Maths और Reasoning",499],
    ["Current Affairs Monthly","All Exams","मासिक करंट अफेयर्स",199],
    ["Basic Science Notes","All Exams","Physics, Chemistry और Biology",0]
  ],
  qs: [
    ["भारतीय संविधान कब लागू हुआ?",["15 अगस्त 1947","26 जनवरी 1950","26 नवंबर 1949","2 अक्टूबर 1950"],1],
    ["भारत की पहली passenger train किन स्थानों के बीच चली?",["दिल्ली–आगरा","मुंबई–ठाणे","हावड़ा–पटना","चेन्नई–मैसूर"],1],
    ["बल की SI इकाई क्या है?",["जूल","वाट","न्यूटन","पास्कल"],2],
    ["रक्त को पंप कौन करता है?",["फेफड़े","हृदय","यकृत","गुर्दे"],1],
    ["सौरमंडल का सबसे बड़ा ग्रह?",["पृथ्वी","मंगल","शनि","बृहस्पति"],3]
  ],
  extra: []
};

let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(key) || "{}") || {};
} catch(e) {}

let s = {...seed, ...saved, user:null};
let quiz = null;
let timer = null;
let busy = false;
let registrationInProgress = false;

function save() {
  localStorage.setItem(key, JSON.stringify({...s, user:null}));
}

function toast(message) {
  const el = $("#toast");
  if (!el) {
    alert(message);
    return;
  }
  el.textContent = message;
  el.style.display = "block";
  setTimeout(() => el.style.display = "none", 3500);
}

function esc(x) {
  return String(x ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;",
    "<":"&lt;",
    ">":"&gt;",
    '"':"&quot;",
    "'":"&#39;"
  }[c]));
}

function courses() {
  return [...s.courses, ...s.extra];
}

function go(tab) {
  s.tab = tab;
  save();
  render();
}

function render() {
  const nav = $("#nav");
  if (nav) nav.hidden = !s.user;

  document.querySelectorAll("[data-tab]").forEach(b => {
    b.classList.toggle("active", b.dataset.tab === s.tab);
    b.onclick = () => go(b.dataset.tab);
  });

  if (!s.user) {
    login();
    return;
  }

  ({
    home,
    courses: coursePage,
    tests,
    results,
    profile
  }[s.tab] || home)();
}

/* LOGIN + REGISTRATION */

function login() {
  const app = $("#app");
  if (!app) return;

  app.innerHTML = `
    <section class="hero">
      <small>LEARN • PREPARE • SUCCESS</small>
      <h1>APEX PREPRATION ACADEMY</h1>
      <p>KUMAR ANKUR SIR</p>
      <p>आपकी सफलता की तैयारी यहाँ से शुरू होती है।</p>
    </section>

    <div class="card">
      <h2 id="authTitle">Student Login</h2>

      <div id="loginForm">
        <label>Email ID</label>
        <input id="loginEmail" type="email" placeholder="अपना Email लिखें">

        <label>Password</label>
        <input id="loginPassword" type="password" placeholder="अपना Password लिखें">

<button class="primary" id="loginBtn"
  style="display:block!important;visibility:visible!important;
  opacity:1!important;width:100%;min-height:48px;
  background:#1255a5;color:white;border:0;
  border-radius:10px;margin-top:15px;font-size:16px;
  font-weight:bold;">
  Login
</button>

        <p style="text-align:center;margin-top:15px">
          नया विद्यार्थी हैं?
          <a href="#" id="showRegister">Registration करें</a>
        </p>

        <p style="text-align:center">
          <a href="#" id="forgotPassword">Password भूल गए?</a>
        </p>
      </div>

      <div id="registerForm" hidden>
        <label>विद्यार्थी का पूरा नाम *</label>
        <input id="regName" placeholder="अपना पूरा नाम">

        <label>मोबाइल नंबर *</label>
        <input id="regMobile" type="tel" inputmode="numeric"
          maxlength="10" placeholder="10 अंकों का मोबाइल नंबर">

        <label>Email ID *</label>
        <input id="regEmail" type="email" placeholder="अपना Email लिखें">

        <label>राज्य *</label>
        <input id="regState" placeholder="अपना राज्य लिखें">

        <label>परीक्षा का नाम *</label>
        <select id="regExam">
          <option value="">परीक्षा चुनें</option>
          <option>RRB ALP</option>
          <option>RRB NTPC</option>
          <option>Railway Group D</option>
          <option>RRB Technician</option>
          <option>RPF Constable</option>
          <option>Other State Exams</option>
          <option>Other Exams</option>
        </select>

        <label>Password *</label>
        <input id="regPassword" type="password" placeholder="कम से कम 6 अक्षर">

        <label>Confirm Password *</label>
        <input id="regConfirm" type="password" placeholder="Password दोबारा लिखें">

        <button class="primary" id="registerBtn" style="width:100%;margin-top:15px">
          Register Now
        </button>

        <p style="text-align:center;margin-top:15px">
          पहले से अकाउंट है?
          <a href="#" id="showLogin">Login करें</a>
        </p>
      </div>

      <p class="muted" style="text-align:center;margin-top:15px">
        सुरक्षित विद्यार्थी अकाउंट • APEX PREPRATION ACADEMY
      </p>
    </div>
  `;

  $("#showRegister").onclick = e => {
    e.preventDefault();
    $("#loginForm").hidden = true;
    $("#registerForm").hidden = false;
    $("#authTitle").textContent = "Student Registration";
  };

  $("#showLogin").onclick = e => {
    e.preventDefault();
    $("#registerForm").hidden = true;
    $("#loginForm").hidden = false;
    $("#authTitle").textContent = "Student Login";
  };

  $("#registerBtn").onclick = registerStudent;
  $("#loginBtn").onclick = loginStudent;
  $("#forgotPassword").onclick = resetPassword;
}

/* REGISTER STUDENT */

async function registerStudent() {
  if (busy) return;

  const name = $("#regName").value.trim();
  const mobile = $("#regMobile").value.trim();
  const email = $("#regEmail").value.trim().toLowerCase();
  const state = $("#regState").value.trim();
  const exam = $("#regExam").value;
  const password = $("#regPassword").value;
  const confirm = $("#regConfirm").value;

  if (!name || !mobile || !email || !state || !exam || !password || !confirm) {
    return toast("सभी जरूरी जानकारी भरें।");
  }

  if (!/^[0-9]{10}$/.test(mobile)) {
    return toast("सही 10 अंकों का मोबाइल नंबर भरें।");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return toast("सही Email ID भरें।");
  }

  if (password.length < 6) {
    return toast("Password कम से कम 6 अक्षर का होना चाहिए।");
  }

  if (password !== confirm) {
    return toast("दोनों Password एक जैसे नहीं हैं।");
  }

  busy = true;
  registrationInProgress = true;

  const btn = $("#registerBtn");
  btn.disabled = true;
  btn.textContent = "Account बनाया जा रहा है...";

  let accountCreated = false;

  try {
    const result = await auth.createUserWithEmailAndPassword(email, password);
    const user = result.user;
    accountCreated = true;

    const studentData = {
      uid: user.uid,
      name,
      mobile,
      email,
      state,
      exam,
      role: "student",
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    await db.collection("students").doc(user.uid).set(studentData);

    s.user = {
      uid: user.uid,
      n: name,
      p: mobile,
      email,
      state,
      exam
    };

    s.tab = "home";
    save();
    render();
    toast("Registration सफल हुआ! आपका Dashboard तैयार है।");

  } catch(e) {
    console.error(e);

    if (accountCreated && auth.currentUser) {
      try {
        await auth.signOut();
      } catch(signOutError) {
        console.error(signOutError);
      }
    }

    toast(firebaseError(e));

  } finally {
    registrationInProgress = false;
    busy = false;

    const b = $("#registerBtn");
    if (b) {
      b.disabled = false;
      b.textContent = "Register Now";
    }
  }
}

/* LOGIN STUDENT */

async function loginStudent() {
  if (busy) return;

  const email = $("#loginEmail").value.trim().toLowerCase();
  const password = $("#loginPassword").value;

  if (!email || !password) {
    return toast("Email और Password भरें।");
  }

  busy = true;

  const btn = $("#loginBtn");
  btn.disabled = true;
  btn.textContent = "Login हो रहा है...";

  try {
    await auth.signInWithEmailAndPassword(email, password);
    toast("Login सफल हुआ!");

  } catch(e) {
    console.error(e);
    toast(firebaseError(e));

  } finally {
    busy = false;

    const b = $("#loginBtn");
    if (b) {
      b.disabled = false;
      b.textContent = "Login";
    }
  }
}

/* FORGOT PASSWORD */

async function resetPassword(e) {
  e.preventDefault();

  const email = $("#loginEmail").value.trim().toLowerCase();

  if (!email) {
    return toast("पहले अपना Email ID भरें।");
  }

  try {
    await auth.sendPasswordResetEmail(email);
    toast("Password reset link आपके Email पर भेज दिया गया है।");
  } catch(err) {
    console.error(err);
    toast(firebaseError(err));
  }
}

/* FIREBASE ERROR MESSAGES */

function firebaseError(e) {
  const code = e.code || "";

  const messages = {
    "auth/email-already-in-use":"इस Email से पहले ही अकाउंट बना हुआ है।",
    "auth/invalid-email":"Email ID सही नहीं है।",
    "auth/weak-password":"Password कमजोर है। कम से कम 6 अक्षर रखें।",
    "auth/user-not-found":"इस Email से कोई अकाउंट नहीं मिला।",
    "auth/wrong-password":"Password गलत है।",
    "auth/invalid-credential":"Email या Password गलत है।",
    "auth/network-request-failed":"Internet कनेक्शन चेक करें।",
    "auth/too-many-requests":"बहुत बार कोशिश हुई है। थोड़ी देर बाद प्रयास करें।",
    "permission-denied":"Firestore अनुमति नहीं मिली। Security Rules चेक करें।"
  };

  return messages[code] || ("समस्या: " + (e.message || code));
}

/* AUTH SESSION */

auth.onAuthStateChanged(async user => {
  // Registration के दौरान Profile document बनने तक इंतजार करें।
  if (registrationInProgress) return;

  if (!user) {
    s.user = null;
    s.tab = "home";
    render();
    return;
  }

  try {
    const doc = await db.collection("students").doc(user.uid).get();

    if (!doc.exists) {
      toast("विद्यार्थी Profile नहीं मिली।");
      await auth.signOut();
      return;
    }

    const d = doc.data();

    s.user = {
      uid: user.uid,
      n: d.name || "Student",
      p: d.mobile || "",
      email: d.email || user.email || "",
      state: d.state || "",
      exam: d.exam || ""
    };

    s.tab = "home";
    save();
    render();

  } catch(e) {
    console.error(e);
    toast("Profile लोड नहीं हुई: " + e.message);
  }
});

/* HOME DASHBOARD */


function home() {
  const totalCourses = courses().length;
  const totalResults = s.results.length;

  $("#app").innerHTML = `
    <section class="dash-hero">
      <div class="dash-top">
        <div>
          <small>WELCOME TO</small>
          <h2>APEX PREPRATION ACADEMY</h2>
          <p>LEARN • PREPARE • SUCCESS</p>
        </div>
<img class="dash-logo"
     src="./apex-logo.png.png"
     alt="APEX Academy Logo">
      </div>

      <div class="dash-teacher">
        <div>
          <small>YOUR MENTOR</small>
          <h1>KUMAR<br>ANKUR SIR</h1>
          <p>आपकी सफलता, हमारा लक्ष्य!</p>
        </div>
        <img src="./teacher_photo.png.png"
             alt="Kumar Ankur Sir">
      </div>
    </section>

    <div class="dash-welcome">
      <small>STUDENT DASHBOARD</small>
      <h2>नमस्ते, ${esc(s.user.n)}! 👋</h2>
      <p>आज अपनी तैयारी को एक कदम आगे बढ़ाएँ।</p>
    </div>

    <div class="dash-stats">
      <div><strong>${totalCourses}</strong><span>Courses</span></div>
      <div><strong>${totalResults}</strong><span>Tests Given</span></div>
      <div><strong>${esc(s.user.exam || "—")}</strong><span>Your Exam</span></div>
    </div>

    <h3 class="dash-heading">अपनी पढ़ाई शुरू करें</h3>

    <div class="dash-actions">
      <div class="dash-action" onclick="go('courses')">
        <span>📚</span>
        <b>My Courses</b>
        <small>Study Material</small>
      </div>

      <div class="dash-action" onclick="go('tests')">
        <span>📝</span>
        <b>Mock Tests</b>
        <small>Practice Tests</small>
      </div>

      <div class="dash-action" onclick="go('results')">
        <span>🏆</span>
        <b>My Results</b>
        <small>Test Performance</small>
      </div>

      <div class="dash-action" onclick="go('profile')">
        <span>👤</span>
        <b>My Profile</b>
        <small>Student Details</small>
      </div>
    </div>

    <h3 class="dash-heading">अपनी परीक्षा चुनें</h3>

    <div class="dash-exams">
      ${["RRB ALP","RRB NTPC","Railway Group D",
         "RRB Technician","RPF Constable","Other Exams"]
        .map(x => `<div>🚆 ${x}</div>`).join("")}
    </div>

    <div class="dash-footer">
      <b>APEX PREPRATION ACADEMY</b>
      <p>Guided by KUMAR ANKUR SIR</p>
    </div>
  `;
}

/* COURSES */

function coursePage() {
  $("#app").innerHTML =
    '<h2>Courses & Study Material</h2><p class="muted">Free + Paid Courses</p>' +
    courses().map((c,i) => `
      <div class="card">
        <div class="row">
          <b>${esc(c[0])}</b>
          <span class="pill">${c[3] ? "PAID" : "FREE"}</span>
        </div>
        <p class="muted">${esc(c[1])} • ${esc(c[2])}</p>
        <div class="row">
          <b>${c[3] ? "₹" + c[3] : "Free"}</b>
          <button class="soft" onclick="buy(${i})">
            ${c[3] ? "View Course" : "Open Course"}
          </button>
        </div>
      </div>
    `).join("");
}

function buy(i) {
  const c = courses()[i];

  $("#app").innerHTML = `
    <div class="card">
      <h2>${esc(c[0])}</h2>
      <h3>${c[3] ? "Fee ₹" + c[3] : "Free Course"}</h3>
      <p class="muted">Course content अभी upload होना बाकी है।</p>
      <button class="soft" onclick="go('courses')">Back to Courses</button>
    </div>
  `;
}

/* MOCK TESTS */

function tests() {
  $("#app").innerHTML = '<h2>Online Mock Tests</h2>' +
    ["RRB ALP","RRB NTPC","Railway Group D","RRB Technician","RPF Constable","Other Exams"]
      .map(x => `
        <div class="card row">
          <b>${x}<small style="display:block">5 Questions • 5 Minutes</small></b>
          <button class="primary" onclick="start('${x}')">Start</button>
        </div>
      `).join("");
}

function start(exam) {
  quiz = {exam, i:0, a:{}, left:300};
  drawQuiz();

  clearInterval(timer);

  timer = setInterval(() => {
    if (!quiz) return;
    quiz.left--;

    const t = $("#tm");
    if (t) t.textContent = fmt(quiz.left);

    if (quiz.left <= 0) finish();
  }, 1000);
}

function fmt(n) {
  return Math.floor(n/60) + ":" + String(n%60).padStart(2,"0");
}

function drawQuiz() {
  const q = s.qs[quiz.i];

  $("#app").innerHTML = `
    <div class="row">
      <b>${esc(quiz.exam)}</b>
      <b id="tm">${fmt(quiz.left)}</b>
    </div>

    <div class="bar">
      <span style="width:${(quiz.i+1)/s.qs.length*100}%"></span>
    </div>

    <p class="muted">Question ${quiz.i+1}/${s.qs.length}</p>

    <div class="card">
      <h2>${esc(q[0])}</h2>
      ${q[1].map((o,j) => `
        <button class="option ${quiz.a[quiz.i]===j ? "sel" : ""}"
          onclick="pick(${j})">
          ${"ABCD"[j]}. ${esc(o)}
        </button>
      `).join("")}
    </div>

    <div class="row">
      <button class="soft" onclick="prev()" ${quiz.i===0 ? "disabled" : ""}>
        Previous
      </button>
      <button class="primary" onclick="next()">
        ${quiz.i===s.qs.length-1 ? "Submit" : "Next"}
      </button>
    </div>
  `;
}

function pick(j) {
  quiz.a[quiz.i] = j;
  drawQuiz();
}

function prev() {
  if (quiz.i > 0) {
    quiz.i--;
    drawQuiz();
  }
}

function next() {
  if (quiz.i === s.qs.length-1) {
    finish();
  } else {
    quiz.i++;
    drawQuiz();
  }
}

function finish() {
  if (!quiz) return;

  clearInterval(timer);

  const score = s.qs.reduce(
    (a,q,i) => a + (quiz.a[i] === q[2] ? 1 : 0), 0
  );

  s.results.unshift({
    exam: quiz.exam,
    score,
    total: s.qs.length,
    date: new Date().toLocaleString("hi-IN")
  });

  quiz = null;
  save();
  go("results");
}

/* RESULTS */

function results() {
  $("#app").innerHTML = '<h2>My Results</h2>' +
    (s.results.length
      ? s.results.map(r => `
          <div class="card row">
            <div>
              <b>${esc(r.exam)}</b>
              <small style="display:block">${esc(r.date)}</small>
            </div>
            <b>${r.score}/${r.total}</b>
          </div>
        `).join("")
      : '<div class="card">अभी कोई रिजल्ट नहीं। Mock Test देकर शुरुआत करें।</div>');
}

/* STUDENT PROFILE */

function profile() {
  $("#app").innerHTML = `
    <h2>Student Profile</h2>

    <div class="card">
      <div class="logo" style="display:inline-block">A</div>
      <h2>${esc(s.user.n)}</h2>
      <p><b>Mobile:</b> ${esc(s.user.p)}</p>
      <p><b>Email:</b> ${esc(s.user.email)}</p>
      <p><b>State:</b> ${esc(s.user.state)}</p>
      <p><b>Exam:</b> ${esc(s.user.exam)}</p>
      <span class="pill">Student</span>
    </div>

    <div class="card">
      <button class="primary" onclick="logout()">Logout</button>
    </div>
  `;
}

/* LOGOUT */

async function logout() {
  try {
    await auth.signOut();
    s.user = null;
    s.tab = "home";
    render();
    toast("Logout सफल हुआ।");
  } catch(e) {
    toast(firebaseError(e));
  }
}

/* SERVICE WORKER */

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(e => {
      console.log("Service Worker:", e);
    });
  });
}
