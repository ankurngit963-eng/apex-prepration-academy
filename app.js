/* APEX PREPRATION ACADEMY | KUMAR ANKUR SIR */
const firebaseConfig = {
  apiKey: "AIzaSyAq8t5ggyhLIwIxSwbBezXJ_K-wH2OLvm8",
  authDomain: "apex-prepration-academy.firebaseapp.com",
  projectId: "apex-prepration-academy",
  storageBucket: "apex-prepration-academy.firebasestorage.app",
  messagingSenderId: "597588157460",
  appId: "1:597588157460:web:455442567336f36faab301",
  measurementId: "G-H2D097ZX8V"
};
if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
const auth=firebase.auth(), db=firebase.firestore();
const $=q=>document.querySelector(q), STORE="apex_demo_v1";
const seed={
 user:null,tab:"home",results:[],extra:[],
 courses:[
 ["Railway GK + GS Foundation","All Railway Exams","बेसिक से एडवांस GK और GS",0],
 ["RRB ALP Complete Batch","RRB ALP","Physics, Maths, Reasoning और Technical",999],
 ["RRB NTPC Preparation","RRB NTPC","CBT की सम्पूर्ण तैयारी",799],
 ["Group D Practice Course","Railway Group D","GK, Science, Maths और Reasoning",499],
 ["Current Affairs Monthly","All Exams","मासिक करंट अफेयर्स",199],
 ["Basic Science Notes","All Exams","Physics, Chemistry और Biology",0]],
 qs:[
 ["भारतीय संविधान कब लागू हुआ?",["15 अगस्त 1947","26 जनवरी 1950","26 नवंबर 1949","2 अक्टूबर 1950"],1],
 ["भारत की पहली passenger train किन स्थानों के बीच चली?",["दिल्ली–आगरा","मुंबई–ठाणे","हावड़ा–पटना","चेन्नई–मैसूर"],1],
 ["बल की SI इकाई क्या है?",["जूल","वाट","न्यूटन","पास्कल"],2],
 ["रक्त को पंप कौन करता है?",["फेफड़े","हृदय","यकृत","गुर्दे"],1],
 ["सौरमंडल का सबसे बड़ा ग्रह?",["पृथ्वी","मंगल","शनि","बृहस्पति"],3]]
};
let old={};try{old=JSON.parse(localStorage.getItem(STORE)||"{}")||{}}catch(e){}
let s={...seed,...old,user:null},quiz=null,timer=null,busy=false,registrationInProgress=false;
const esc=x=>String(x??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function save(){try{localStorage.setItem(STORE,JSON.stringify({...s,user:null}))}catch(e){}}
function toast(msg){const el=$("#toast");if(!el){alert(msg);return}el.textContent=msg;el.classList.add("show");clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove("show"),3500)}
function courses(){return [...s.courses,...(s.extra||[])]}
function go(tab){s.tab=tab;save();render();window.scrollTo({top:0,behavior:"smooth"})}
function render(){
 const nav=$("#nav");if(nav)nav.hidden=!s.user;
 document.querySelectorAll("[data-tab]").forEach(b=>{b.classList.toggle("active",b.dataset.tab===s.tab);b.onclick=()=>go(b.dataset.tab)});
 if(!s.user){login();return}
 ({home,courses:coursePage,tests,results,profile}[s.tab]||home)();
}
function login(){
 $("#app").innerHTML=`
 <section class="login-brand">
  <img class="login-logo" src="./apex-logo.png.png" alt="APEX Logo" onerror="this.style.display='none'">
  <div><span class="eyebrow light">LEARN • PREPARE • SUCCESS</span>
   <h1>APEX PREPRATION ACADEMY</h1><p>KUMAR ANKUR SIR</p><p>आपकी सफलता की तैयारी यहाँ से शुरू होती है।</p></div>
 </section>
 <section class="auth-card">
  <div class="auth-heading"><span class="eyebrow">STUDENT PORTAL</span><h2 id="authTitle">Student Login</h2><p>अपने अकाउंट से लॉगिन करके पढ़ाई शुरू करें।</p></div>
  <div id="loginForm">
   <label>Email ID</label><input id="loginEmail" type="email" autocomplete="username" placeholder="अपना Email लिखें">
   <label>Password</label><input id="loginPassword" type="password" autocomplete="current-password" placeholder="अपना Password लिखें">
   <button type="button" class="primary auth-submit" id="loginBtn">Login करें</button>
   <p class="auth-switch">नया विद्यार्थी हैं? <a href="#" id="showRegister">Registration करें</a></p>
   <p class="auth-switch"><a href="#" id="forgotPassword">Password भूल गए?</a></p>
  </div>
  <div id="registerForm" hidden>
   <label>विद्यार्थी का पूरा नाम *</label><input id="regName" placeholder="अपना पूरा नाम">
   <label>मोबाइल नंबर *</label><input id="regMobile" type="tel" inputmode="numeric" maxlength="10" placeholder="10 अंकों का मोबाइल नंबर">
   <label>Email ID *</label><input id="regEmail" type="email" placeholder="अपना Email लिखें">
   <label>राज्य *</label><input id="regState" placeholder="अपना राज्य लिखें">
   <label>परीक्षा का नाम *</label><select id="regExam"><option value="">परीक्षा चुनें</option><option>RRB ALP</option><option>RRB NTPC</option><option>Railway Group D</option><option>RRB Technician</option><option>RPF Constable</option><option>Other State Exams</option><option>Other Exams</option></select>
   <label>Password *</label><input id="regPassword" type="password" placeholder="कम से कम 6 अक्षर">
   <label>Confirm Password *</label><input id="regConfirm" type="password" placeholder="Password दोबारा लिखें">
   <button type="button" class="primary auth-submit" id="registerBtn">Registration करें</button>
   <p class="auth-switch">पहले से अकाउंट है? <a href="#" id="showLogin">Login करें</a></p>
  </div>
  <p class="secure-note">सुरक्षित विद्यार्थी अकाउंट • APEX PREPRATION ACADEMY</p>
 </section>`;
 $("#showRegister").onclick=e=>{e.preventDefault();$("#loginForm").hidden=true;$("#registerForm").hidden=false;$("#authTitle").textContent="Student Registration"};
 $("#showLogin").onclick=e=>{e.preventDefault();$("#registerForm").hidden=true;$("#loginForm").hidden=false;$("#authTitle").textContent="Student Login"};
 $("#registerBtn").onclick=registerStudent;$("#loginBtn").onclick=loginStudent;$("#forgotPassword").onclick=resetPassword;
 ["loginEmail","loginPassword"].forEach(id=>$("#"+id).addEventListener("keydown",e=>{if(e.key==="Enter")loginStudent()}));
}
async function registerStudent(){
 if(busy)return;
 const name=$("#regName").value.trim(),mobile=$("#regMobile").value.trim(),email=$("#regEmail").value.trim().toLowerCase(),state=$("#regState").value.trim(),exam=$("#regExam").value,password=$("#regPassword").value,confirm=$("#regConfirm").value;
 if(!name||!mobile||!email||!state||!exam||!password||!confirm)return toast("सभी जरूरी जानकारी भरें।");
 if(!/^[0-9]{10}$/.test(mobile))return toast("सही 10 अंकों का मोबाइल नंबर भरें।");
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))return toast("सही Email ID भरें।");
 if(password.length<6)return toast("Password कम से कम 6 अक्षर का होना चाहिए।");
 if(password!==confirm)return toast("दोनों Password एक जैसे नहीं हैं।");
 busy=true;registrationInProgress=true;const btn=$("#registerBtn");btn.disabled=true;btn.textContent="Account बनाया जा रहा है...";let created=false;
 try{
  const result=await auth.createUserWithEmailAndPassword(email,password);created=true;
  const u=result.user;
  await db.collection("students").doc(u.uid).set({uid:u.uid,name,mobile,email,state,exam,role:"student",createdAt:firebase.firestore.FieldValue.serverTimestamp()});
  s.user={uid:u.uid,n:name,p:mobile,email,state,exam};s.tab="home";save();render();toast("Registration सफल हुआ! Dashboard तैयार है।");
 }catch(e){console.error(e);if(created&&auth.currentUser){try{await auth.signOut()}catch(x){console.error(x)}}toast(firebaseError(e))}
 finally{registrationInProgress=false;busy=false;const b=$("#registerBtn");if(b){b.disabled=false;b.textContent="Registration करें"}}
}
async function loginStudent(){
 if(busy)return;const email=$("#loginEmail").value.trim().toLowerCase(),password=$("#loginPassword").value;
 if(!email||!password)return toast("Email और Password भरें।");
 busy=true;const b=$("#loginBtn");b.disabled=true;b.textContent="Login हो रहा है...";
 try{await auth.signInWithEmailAndPassword(email,password);toast("Login सफल हुआ!")}
 catch(e){console.error(e);toast(firebaseError(e))}
 finally{busy=false;const x=$("#loginBtn");if(x){x.disabled=false;x.textContent="Login करें"}}
}
async function resetPassword(e){e.preventDefault();const email=$("#loginEmail").value.trim().toLowerCase();if(!email)return toast("पहले अपना Email ID भरें।");try{await auth.sendPasswordResetEmail(email);toast("Password reset link आपके Email पर भेज दिया गया है।")}catch(x){toast(firebaseError(x))}}
function firebaseError(e){const m={"auth/email-already-in-use":"इस Email से पहले ही अकाउंट बना हुआ है। Login करें।","auth/invalid-email":"Email ID सही नहीं है।","auth/weak-password":"Password कम से कम 6 अक्षर का रखें।","auth/user-not-found":"इस Email से अकाउंट नहीं मिला।","auth/wrong-password":"Password गलत है।","auth/invalid-credential":"Email या Password गलत है।","auth/network-request-failed":"Internet कनेक्शन चेक करें।","auth/too-many-requests":"थोड़ी देर बाद फिर कोशिश करें।","permission-denied":"Firestore अनुमति नहीं मिली। Security Rules चेक करें।"};return m[e.code]||("समस्या: "+(e.message||e.code))}
auth.onAuthStateChanged(async user=>{
 if(registrationInProgress)return;
 if(!user){s.user=null;s.tab="home";render();return}
 try{const doc=await db.collection("students").doc(user.uid).get();if(!doc.exists){toast("विद्यार्थी Profile नहीं मिली।");await auth.signOut();return}
 const d=doc.data();s.user={uid:user.uid,n:d.name||"Student",p:d.mobile||"",email:d.email||user.email||"",state:d.state||"",exam:d.exam||""};s.tab="home";save();render()
 }catch(e){console.error(e);toast("Profile लोड नहीं हुई: "+e.message)}
});
function home(){
 $("#app").innerHTML=`
 <section class="dash-hero"><div class="dash-top"><div><span class="eyebrow light">WELCOME TO</span><h2>APEX PREPRATION ACADEMY</h2><p>LEARN • PREPARE • SUCCESS</p></div><img class="dash-logo" src="./apex-logo.png.png" alt="Academy Logo" onerror="this.style.display='none'"></div>
 <div class="dash-teacher"><div><span class="eyebrow light">YOUR MENTOR</span><h1>KUMAR<br>ANKUR SIR</h1><p>आपकी सफलता, हमारा लक्ष्य!</p></div><img src="./teacher_photo.png.png" alt="Kumar Ankur Sir" onerror="this.style.display='none'"></div></section>
 <section class="dash-welcome"><span class="eyebrow">STUDENT DASHBOARD</span><h2>नमस्ते, ${esc(s.user.n)}! 👋</h2><p>आज अपनी तैयारी को एक कदम आगे बढ़ाएँ।</p></section>
 <section class="dash-stats"><div><strong>${courses().length}</strong><span>Courses</span></div><div><strong>${s.results.length}</strong><span>Tests Given</span></div><div><strong>${esc(s.user.exam||"—")}</strong><span>Your Exam</span></div></section>
 <h3 class="section-title">अपनी पढ़ाई शुरू करें</h3><section class="dash-actions">
 <button class="dash-action" onclick="go('courses')"><span>📚</span><b>My Courses</b><small>Study Material</small></button>
 <button class="dash-action" onclick="go('tests')"><span>📝</span><b>Mock Tests</b><small>Practice Tests</small></button>
 <button class="dash-action" onclick="go('results')"><span>🏆</span><b>My Results</b><small>Test Performance</small></button>
 <button class="dash-action" onclick="go('profile')"><span>👤</span><b>My Profile</b><small>Student Details</small></button></section>
 <h3 class="section-title">अपनी परीक्षा चुनें</h3><section class="dash-exams">${["RRB ALP","RRB NTPC","Railway Group D","RRB Technician","RPF Constable","Other Exams"].map(x=>`<button onclick="go('tests')">🚆 ${x}</button>`).join("")}</section>
 <footer class="dash-footer"><b>APEX PREPRATION ACADEMY</b><p>Guided by KUMAR ANKUR SIR</p></footer>`;
}
function coursePage(){$("#app").innerHTML=`<div class="page-heading"><span class="eyebrow">LEARN WITH APEX</span><h2>Courses & Study Material</h2><p>Free और paid courses की सूची</p></div>`+courses().map((c,i)=>`<article class="card"><div class="row"><b>${esc(c[0])}</b><span class="pill">${c[3]?"PAID":"FREE"}</span></div><p class="muted">${esc(c[1])} • ${esc(c[2])}</p><div class="row"><b>${c[3]?"₹"+c[3]:"Free"}</b><button class="soft" onclick="buy(${i})">${c[3]?"View Course":"Open Course"}</button></div></article>`).join("")+`<p class="notice">अभी course सूची demo है। वास्तविक वीडियो और PDF सामग्री बाद में जोड़ी जाएगी।</p>`}
function buy(i){const c=courses()[i];$("#app").innerHTML=`<section class="card"><h2>${esc(c[0])}</h2><h3>${c[3]?"Fee ₹"+c[3]:"Free Course"}</h3><p class="muted">इस course का वीडियो/PDF content अभी upload होना बाकी है।</p><button class="soft" onclick="go('courses')">← Back to Courses</button></section>`}
function tests(){$("#app").innerHTML=`<div class="page-heading"><span class="eyebrow">PRACTICE ZONE</span><h2>Online Mock Tests</h2><p>अपनी तैयारी जाँचें</p></div>`+["RRB ALP","RRB NTPC","Railway Group D","RRB Technician","RPF Constable","Other Exams"].map(x=>`<article class="card test-card"><div><b>${x}</b><small>5 Questions • 5 Minutes • Demo Test</small></div><button class="primary" onclick="start('${x}')">Start Test</button></article>`).join("")}
function start(exam){quiz={exam,i:0,a:{},left:300};drawQuiz();clearInterval(timer);timer=setInterval(()=>{if(!quiz)return;quiz.left--;const t=$("#tm");if(t)t.textContent=fmt(quiz.left);if(quiz.left<=0)finish()},1000)}
function fmt(n){return Math.floor(n/60)+":"+String(n%60).padStart(2,"0")}
function drawQuiz(){const q=s.qs[quiz.i];$("#app").innerHTML=`<div class="quiz-top"><b>${esc(quiz.exam)}</b><b id="tm">${fmt(quiz.left)}</b></div><div class="bar"><span style="width:${(quiz.i+1)/s.qs.length*100}%"></span></div><p class="muted">Question ${quiz.i+1}/${s.qs.length}</p><section class="card"><h2>${esc(q[0])}</h2>${q[1].map((o,j)=>`<button class="option ${quiz.a[quiz.i]===j?"sel":""}" onclick="pick(${j})">${"ABCD"[j]}. ${esc(o)}</button>`).join("")}</section><div class="row"><button class="soft" onclick="prev()" ${quiz.i===0?"disabled":""}>Previous</button><button class="primary" onclick="next()">${quiz.i===s.qs.length-1?"Submit Test":"Next"}</button></div>`}
function pick(j){quiz.a[quiz.i]=j;drawQuiz()}
function prev(){if(quiz&&quiz.i>0){quiz.i--;drawQuiz()}}
function next(){if(!quiz)return;if(quiz.i===s.qs.length-1)finish();else{quiz.i++;drawQuiz()}}
function finish(){if(!quiz)return;clearInterval(timer);const score=s.qs.reduce((a,q,i)=>a+(quiz.a[i]===q[2]?1:0),0);s.results.unshift({exam:quiz.exam,score,total:s.qs.length,date:new Date().toLocaleString("hi-IN")});quiz=null;save();go("results");toast("Test पूरा हुआ! आपका Result तैयार है।")}
function results(){$("#app").innerHTML=`<div class="page-heading"><span class="eyebrow">YOUR PERFORMANCE</span><h2>My Results</h2></div>`+(s.results.length?s.results.map(r=>`<article class="card result-card"><div><b>${esc(r.exam)}</b><small>${esc(r.date)}</small></div><strong>${r.score}/${r.total}</strong></article>`).join(""):`<div class="card empty-state"><span>🏆</span><h3>अभी कोई रिजल्ट नहीं</h3><p>Mock Test देकर शुरुआत करें।</p><button class="primary" onclick="go('tests')">Mock Test शुरू करें</button></div>`)+`<p class="notice">अभी results इसी browser में सेव होते हैं; दूसरे device पर sync नहीं होते।</p>`}
function profile(){$("#app").innerHTML=`<div class="page-heading"><span class="eyebrow">STUDENT ACCOUNT</span><h2>My Profile</h2></div><section class="card profile-card"><div class="profile-avatar">A</div><h2>${esc(s.user.n)}</h2><span class="pill">STUDENT</span><div class="profile-details"><p><b>Mobile:</b><span>${esc(s.user.p)}</span></p><p><b>Email:</b><span>${esc(s.user.email)}</span></p><p><b>State:</b><span>${esc(s.user.state)}</span></p><p><b>Exam:</b><span>${esc(s.user.exam)}</span></p></div></section><section class="card"><button class="danger" onclick="logout()">Logout</button></section>`}
async function logout(){try{clearInterval(timer);quiz=null;await auth.signOut();s.user=null;s.tab="home";render();toast("Logout सफल हुआ।")}catch(e){toast(firebaseError(e))}}
document.addEventListener("DOMContentLoaded",render);
