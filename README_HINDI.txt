APEX PREPRATION ACADEMY — MOBILE APP PROJECT

यह एक मोबाइल-फ्रेंडली PWA prototype है। यह ZIP सीधे APK नहीं है।

शामिल सुविधाएँ:
- Student demo login (नाम + मोबाइल नंबर; SMS OTP नहीं)
- Home dashboard और Railway exam categories
- Free + Paid course catalogue
- UPI और online gateway के विकल्प (अभी केवल UI; असली payment नहीं)
- Sample MCQ test, timer, previous/next, submit और score
- Result history (इसी browser में)
- Demo Admin: course और questions जोड़ना
- JSON backup
- PWA manifest और offline cache

सीमाएँ:
- Login, courses, questions और results फोन के browser local storage में रहते हैं; दूसरे फोन/विद्यार्थी से sync नहीं होते।
- Admin demo सुरक्षित नहीं है; production में role-based server security जरूरी है।
- Live OTP, cloud database, verified UPI/payment gateway, video hosting और production APK signing अभी configure नहीं हैं।
- किसी भी payment secret/API key को frontend code में न डालें। Live payment के लिए अधिकृत merchant account और server-side verification चाहिए।

मोबाइल से आगे:
1. ZIP Extract करें।
2. इन फाइलों को HTTPS static hosting पर publish करें।
3. Chrome में hosted URL खोलकर menu ⋮ > Install app / Add to Home screen चुनें।
4. APK packaging के लिए hosted HTTPS URL को PWABuilder जैसे packaging service में दें और उसके build/signing steps पूरे करें।

Brand spelling: APEX PREPRATION ACADEMY
