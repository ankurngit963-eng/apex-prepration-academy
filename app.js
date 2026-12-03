
/* APEX PREPRATION ACADEMY
   Firebase Phone OTP Login + Student App
*/

const firebaseConfig = {
  apiKey: "AIzaSyAq8t5ggyhLIwIxSwbBezXJ_KW-h2OLvm8",
  authDomain: "apex-prepration-academy.firebaseapp.com",
  projectId: "apex-prepration-academy",
  storageBucket: "apex-prepration-academy.firebasestorage.app",
  messagingSenderId: "597588157460",
  appId: "1:597588157460:web:455442567336f36faab301"
};

if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();

const $ = s => document.querySelector(s);
const key = 'apex_demo_v1';

const seed = {
  user: null,
  tab: 'home',
  results: [],
  courses: [
    ['Railway GK + GS Foundation','All Railway Exams','बेसिक से एडवांस GK और GS',0],
    ['RRB ALP Complete Batch','RRB ALP','Physics, Maths, Reasoning और Technical',999],
    ['RRB NTPC Preparation','RRB NTPC','CBT की सम्पूर्ण तैयारी',799],
    ['Group D Practice Course','Railway Group D','GK, Science, Maths और Reasoning',499],
    ['Current Affairs Monthly','All Exams','मासिक करंट अफेयर्स',199],
    ['Basic Science Notes','All Exams','Physics, Chemistry और Biology',0]
  ],
  qs: [
    ['भारतीय संविधान कब लागू हुआ?',['15 अगस्त 1947','26 जनवरी 1950','26 नवंबर 1949','2 अक्टूबर 1950'],1],
    ['भारत की पहली passenger train किन स्थानों के बीच चली?',['दिल्ली–आगरा','मुंबई–ठाणे','हावड़ा–पटना','चेन्नई–मैसूर'],1],
    ['बल की SI इकाई क्या है?',['जूल','वाट','न्यूटन','पास्कल'],2],
    ['रक्त को पंप कौन करता है?',['फेफड़े','हृदय','यकृत','गुर्दे'],1],
    ['सौरमंडल का सबसे बड़ा ग्रह?',['पृथ्वी','मंगल','शनि','बृहस्पति'],3]
  ],
  extra: [],
  added: []
};

let saved = {};
try {
  saved = JSON.parse(localStorage.getItem(key) || '{}') || {};
} catch (_) {}

let s = {...seed,...saved,user:null};
let quiz = null;
let timer = null;
let confirmationResult = null;
let recaptchaVerifier = null;

function save() {
  localStorage.setItem(key,JSON.stringify({...s,user:null}));
}

function toast(t) {
  const e = $('#toast');
  if (!e) return alert(t);
  e.textContent = t;
  e.style.display = 'block';
  setTimeout(()=>e.style.display='none',3000);
}

function esc(x) {
  return String(x).replace(/[&<>"']/g,c=>({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
  }[c]));
}

function courses() {
  return [...s.courses,...s.extra];
}

function go(t) {
  s.tab=t;
  save();
  render();
}

function render() {
  $('#nav').hidden=!s.user;

  document.querySelectorAll('[data-tab]').forEach(b=>{
    b.classList.toggle('active',b.dataset.tab===s.tab);
    b.onclick=()=>go(b.dataset.tab);
  });

  if(!s.user) return login();

  ({home,courses:coursePage,tests,results,profile}[s.tab]||home)();
}

/* STUDENT OTP LOGIN */

function login() {
  $('#app').innerHTML=`
    <section class="hero">
      <small>LEARN • PREPARE • SUCCESS</small>
      <h1>आपकी सफलता की तैयारी यहाँ से शुरू होती है।</h1>
      <p>KUMAR ANKUR SIR</p>
    </section>

    <div class="card">
      <h2>Student Login / Registration</h2>

      <label>पूरा नाम</label>
      <input id="nm" placeholder="अपना नाम">

      <label>मोबाइल नंबर</label>
      <input id="ph" inputmode="numeric"
        maxlength="10" placeholder="10 अंकों का नंबर">

      <div id="recaptcha-container" style="margin:14px 0"></div>

      <button class="primary" id="sendOtp" style="width:100%">
        Send OTP
      </button>

      <div id="otpBox" hidden>
        <label>OTP दर्ज करें</label>
        <input id="otp" inputmode="numeric"
          maxlength="6" placeholder="6 अंकों का OTP">

        <button class="primary" id="verifyOtp" style="width:100%">
          Verify OTP
        </button>
      </div>

      <p class="muted">OTP आपके मोबाइल पर SMS से आएगा।</p>
    </div>
  `;

  if(recaptchaVerifier) {
    try {recaptchaVerifier.clear();} catch(e){}
    recaptchaVerifier=null;
  }

  try {
    recaptchaVerifier=new firebase.auth.RecaptchaVerifier(
      'recaptcha-container',
      {size:'normal'}
    );

    recaptchaVerifier.render().catch(e=>{
      console.error(e);
      toast('reCAPTCHA लोड नहीं हुआ।');
    });

  } catch(e) {
    console.error(e);
    toast('reCAPTCHA शुरू नहीं हुआ।');
  }

  $('#sendOtp').onclick=async()=>{
    const n=$('#nm').value.trim();
    const p=$('#ph').value.trim();

    if(!n) return toast('अपना नाम भरें');

    if(!/^[0-9]{10}$/.test(p))
      return toast('सही 10 अंकों का मोबाइल नंबर भरें');

    if(!recaptchaVerifier)
      return toast('reCAPTCHA तैयार नहीं है।');

    const btn=$('#sendOtp');
    btn.disabled=true;
    btn.textContent='OTP भेजा जा रहा है...';

    try {
      confirmationResult=await auth.signInWithPhoneNumber(
        '+91'+p,
        recaptchaVerifier
      );

      localStorage.setItem('apex_student_name_'+p,n);

      $('#otpBox').hidden=false;
      btn.hidden=true;

      toast('OTP भेज दिया गया है');

    } catch(e) {
      console.error(e);
      toast('OTP नहीं भेजा गया: '+e.message);
      btn.disabled=false;
      btn.textContent='Send OTP';
    }
  };

  $('#verifyOtp').onclick=async()=>{
    const code=$('#otp').value.trim();

    if(!/^[0-9]{6}$/.test(code))
      return toast('6 अंकों का OTP भरें');

    const btn=$('#verifyOtp');
    btn.disabled=true;
    btn.textContent='जाँच हो रही है...';

    try {
      await confirmationResult.confirm(code);
      toast('Login सफल हुआ!');

    } catch(e) {
      console.error(e);
      toast('OTP गलत है या समाप्त हो गया है।');
      btn.disabled=false;
      btn.textContent='Verify OTP';
    }
  };
}

/* HOME */

function home() {
  $('#app').innerHTML=`
    <section class="hero">
      <small>APEX PREPRATION ACADEMY</small>
      <h1>नमस्ते, ${esc(s.user.n)}!</h1>
      <p>आपकी सफलता की तैयारी यहाँ से शुरू होती है।</p>
    </section>

    <div class="grid">
      <div class="card" onclick="go('courses')">📚 <b>Courses</b><small>Free + Paid</small></div>
      <div class="card" onclick="go('tests')">📝 <b>Mock Tests</b><small>Practice online</small></div>
      <div class="card" onclick="go('results')">🏆 <b>Results</b></div>
      <div class="card" onclick="go('profile')">👤 <b>Profile</b></div>
    </div>

    <h2>Exam Categories</h2>
    ${['RRB ALP','RRB NTPC','Railway Group D','RRB Technician','RPF Constable','Other Exams']
      .map(x=>`<div class="card">🚆 ${x}</div>`).join('')}
  `;
}

/* COURSES */

function coursePage() {
  $('#app').innerHTML=
    '<h2>Courses & Study Material</h2><p class="muted">Free + Paid दोनों कोर्स</p>'+
    courses().map((c,i)=>`
      <div class="card">
        <div class="row">
          <b>${esc(c[0])}</b>
          <span class="pill">${c[3]?'PAID':'FREE'}</span>
        </div>

        <p class="muted">${esc(c[1])} • ${esc(c[2])}</p>

        <div class="row">
          <b>${c[3]?'₹'+c[3]:'Free'}</b>
          <button class="soft" onclick="buy(${i})">
            ${c[3]?'Buy Course':'Open Course'}
          </button>
        </div>
      </div>
    `).join('');
}

function buy(i) {
  const c=courses()[i];

  if(!c[3])
    return toast('Course content अगली update में upload होगा');

  $('#app').innerHTML=`
    <div class="card">
      <h2>${esc(c[0])}</h2>
      <h2>Fee ₹${c[3]}</h2>
      <p class="muted">Payment अभी activate नहीं है।</p>

      <button class="primary" style="width:100%;margin:5px"
        onclick="toast('UPI merchant setup अभी बाकी है')">
        UPI Payment
      </button>

      <button class="soft" style="width:100%;margin:5px"
        onclick="toast('Payment gateway setup अभी बाकी है')">
        Online Payment Gateway
      </button>

      <button class="soft" onclick="coursePage()">Back</button>
    </div>
  `;
}

/* TESTS */

function tests() {
  $('#app').innerHTML='<h2>Online Mock Tests</h2>'+
    ['RRB ALP','RRB NTPC','Railway Group D','RRB Technician','RPF Constable','Other Exams']
    .map(x=>`
      <div class="card row">
        <b>${x}<small style="display:block">5 Questions • 5 Minutes</small></b>
        <button class="primary" onclick="start('${x}')">Start</button>
      </div>
    `).join('');
}

function start(exam) {
  quiz={exam,i:0,a:{},left:300};
  drawQuiz();

  clearInterval(timer);

  timer=setInterval(()=>{
    if(!quiz) return;

    quiz.left--;

    let t=$('#tm');
    if(t) t.textContent=fmt(quiz.left);

    if(quiz.left<=0) finish();
  },1000);
}

function fmt(n) {
  return Math.floor(n/60)+':'+String(n%60).padStart(2,'0');
}

function drawQuiz() {
  let q=s.qs[quiz.i];

  $('#app').innerHTML=`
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

      ${q[1].map((o,j)=>`
        <button class="option ${quiz.a[quiz.i]===j?'sel':''}"
          onclick="pick(${j})">
          ${'ABCD'[j]}. ${esc(o)}
        </button>
      `).join('')}
    </div>

    <div class="row">
      <button class="soft" onclick="prev()" ${quiz.i===0?'disabled':''}>
        Previous
      </button>

      <button class="primary" onclick="next()">
        ${quiz.i===s.qs.length-1?'Submit':'Next'}
      </button>
    </div>
  `;
}

function pick(j) {
  quiz.a[quiz.i]=j;
  drawQuiz();
}

function prev() {
  if(quiz.i>0) {
    quiz.i--;
    drawQuiz();
  }
}

function next() {
  if(quiz.i===s.qs.length-1) finish();
  else {
    quiz.i++;
    drawQuiz();
  }
}

function finish() {
  if(!quiz) return;

  clearInterval(timer);

  let score=s.qs.reduce(
    (a,q,i)=>a+(quiz.a[i]===q[2]?1:0),0
  );

  s.results.unshift({
    exam:quiz.exam,
    score,
    total:s.qs.length,
    date:new Date().toLocaleString('hi-IN')
  });

  quiz=null;
  save();
  go('results');
}

/* RESULTS */

function results() {
  $('#app').innerHTML='<h2>My Results</h2>'+
    (s.results.length
      ?s.results.map(r=>`
        <div class="card row">
          <div>
            <b>${esc(r.exam)}</b>
            <small style="display:block">${esc(r.date)}</small>
          </div>
          <b>${r.score}/${r.total}</b>
        </div>
      `).join('')
      :'<div class="card">अभी कोई रिजल्ट नहीं। Mock Test देकर शुरुआत करें।</div>');
}

/* PROFILE */

function profile() {
  $('#app').innerHTML=`
    <div class="card" style="text-align:center">
      <div class="logo" style="display:inline-block">A</div>
      <h2>${esc(s.user.n)}</h2>
      <p>+91 ${esc(s.user.p)}</p>
      <span class="pill">Student</span>
    </div>

    <div class="card">
      <b>Admin Dashboard (Demo)</b>
      <p class="muted">यह अभी local demo है, secure owner-only admin नहीं।</p>
      <button class="soft" onclick="admin()">Open Admin</button>
    </div>

    <div class="card">
      <button onclick="logout()">Logout</button>
    </div>
  `;
}

async function logout() {
  try {
    await auth.signOut();
  } catch(e) {
    toast('Logout में समस्या: '+e.message);
  }
}

/* ADMIN DEMO */

function admin() {
  $('#app').innerHTML=`
    <h2>Admin Dashboard — Demo</h2>

    <div class="card">
      <h3>Add Course</h3>
      <input id="cn" placeholder="Course name">
      <input id="ce" placeholder="Exam">
      <input id="cp" type="number" placeholder="Fee (0 = Free)">
      <textarea id="cd" placeholder="Description"></textarea>
      <button class="primary" onclick="addCourse()">Save Course</button>
    </div>

    <div class="card">
      <h3>Add MCQ Question</h3>
      <textarea id="qq" placeholder="Question"></textarea>

      ${['A','B','C','D'].map(x=>
        `<input id="o${x}" placeholder="Option ${x}">`
      ).join('')}

      <select id="ca">
        <option value="0">Correct A</option>
        <option value="1">Correct B</option>
        <option value="2">Correct C</option>
        <option value="3">Correct D</option>
      </select>

      <button class="primary" onclick="addQ()">Save Question</button>
    </div>

    <div class="card">
      <button class="soft" onclick="backup()">Export Backup JSON</button>
      <p class="muted">डेटा अभी इसी फोन के browser में save होता है।</p>
    </div>

    <button class="soft" onclick="profile()">Back</button>
  `;
}

function addCourse() {
  let n=$('#cn').value.trim();

  if(!n) return toast('Course name भरें');

  s.extra.push([
    n,
    $('#ce').value,
    $('#cd').value,
    Number($('#cp').value)||0
  ]);

  save();
  toast('Course local demo में save हुआ');
  admin();
}

function addQ() {
  let q=$('#qq').value.trim();
  let o=['A','B','C','D'].map(x=>$('#o'+x).value.trim());

  if(!q||o.some(x=>!x))
    return toast('सभी प्रश्न और विकल्प भरें');

  s.qs.push([q,o,Number($('#ca').value)]);

  save();
  toast('Question local demo में save हुआ');
  admin();
}

function backup() {
  let a=document.createElement('a');
  let u=URL.createObjectURL(
    new Blob([JSON.stringify(s,null,2)],{type:'application/json'})
  );

  a.href=u;
  a.download='apex-academy-backup.json';
  a.click();

  URL.revokeObjectURL(u);
}

/* FIREBASE AUTH SESSION */

auth.onAuthStateChanged(user=>{
  if(user && user.phoneNumber) {
    let p=user.phoneNumber.slice(-10);
    let n=localStorage.getItem('apex_student_name_'+p)||'Student';

    s.user={n,p};
    s.tab='home';
  } else {
    s.user=null;
    s.tab='home';
  }

  save();
  render();
});

/* SERVICE WORKER */

if('serviceWorker' in navigator) {
  addEventListener('load',()=>{
    navigator.serviceWorker.register('./sw.js').catch(()=>{});
  });
}
