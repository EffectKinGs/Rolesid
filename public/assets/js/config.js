/* ==========================================================
   FTD Portal — الإعدادات المركزية
   كل ما تحتاج تعدله (الأدمن، الرتب، فايربيس، الخريطة) هنا
   ========================================================== */
window.FTD_CONFIG = {
  /* ---------- الهوية ---------- */
  BRAND: 'F.T.D',
  BRAND_FULL: 'FEDERAL TACTICAL DIRECTORATE',
  EMAIL_DOMAIN: '@ftd.gov',

  /* ---------- حساب الأدمن (غيّرهم قبل النشر لو بتفتح الموقع للعامة) ---------- */
  ADMIN: {
    email: '11@ftd.gov',
    password: '11',
    name: 'System Administrator',
    rank: 'Director'
  },

  MOJ: {
    email: 'moj@ftd.gov',
    passHash: 'dc0c82a81289488d77b3ec09a858e6389074c160865182079a7b04d877cc0b0a',
    name: '𝗠𝗶𝗻𝗶𝘀𝘁𝗲𝗿 𝗼𝗳 𝗝𝘂𝘀𝘁𝗶𝗰𝗲',
    rank: 'Minister of Justice'
  },

  /* ---------- الرتب (من الأعلى للأدنى) ---------- */
  RANKS: [
    'Director',
    'Deputy Director',
    'Associate Deputy Director',
    'Executive Assistant Director',
    'Assistant Director',
    'Deputy Assistant Director',
    'Special Agent in Charge (SAC)',
    'Assistant Special Agent in Charge (ASAC)',
    'Supervisory Special Agent (SSA)',
    'Senior Special Agent',
    'Special Agent'
  ],

  /* الرتب اللي عندها صلاحيات كاملة (حذف / إدارة الموظفين) */
  COMMAND_RANKS: [
    'Director',
    'Deputy Director',
    'Associate Deputy Director',
    'Executive Assistant Director'
  ],

  /* ---------- أسماء مجموعات Firestore ---------- */
  COLLECTIONS: {
    users: 'police_users',
    cases: 'police_cases',
    wanted: 'police_wanted',
    civilians: 'police_civilians',
    duty: 'police_duty',
    markers: 'police_markers',
    nodes: 'police_nodes',
    links: 'police_links',
    logs: 'police_logs',
    tasks: 'police_tasks',
    taskfiles: 'police_taskfiles'
  },

  /* ---------- Firebase (استبدل القيم بمشروعك) ----------
     إذا تركتها YOUR_... يشتغل الموقع بوضع تجريبي محلي (localStorage) */
  FIREBASE: {
    apiKey: 'YOUR_API_KEY',
    authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
    projectId: 'YOUR_PROJECT_ID',
    storageBucket: 'YOUR_PROJECT_ID.firebasestorage.app',
    messagingSenderId: 'YOUR_SENDER_ID',
    appId: 'YOUR_APP_ID'
  },

  /* ---------- الشعار ----------
     ضع شعار القطاع الحقيقي في assets/img/logo.png وهو يظهر تلقائياً،
     وإذا ما وُجد يستخدم ftd_seal.svg */
  LOGO_PRIMARY: 'assets/img/logo.png',
  LOGO_FALLBACK: 'assets/img/ftd_seal.svg',

  /* ---------- الخريطة (تجرب بالترتيب) ----------
     روابط ديسكورد تنتهي صلاحيتها، الأفضل ترفع الصورة في assets/img/map.jpg */
  MAP_URLS: [
    'assets/img/map.jpg',
    'assets/img/map.png'
  ],

  /* ---------- المطور ---------- */
  DEV: { by: 'Dev By SaadEx', discord: '0j.e' }
};
