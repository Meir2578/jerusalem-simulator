// i18n — hébreu par défaut, puis français, puis anglais.
const STR = {
  gameTitle:      { he: 'סימולטור ירושלים', fr: 'Jérusalem Simulator', en: 'Jerusalem Simulator' },
  tagline:        { he: 'יחידת הסדר העירוני. להוריד את המתח, בלי לפגוע באף אחד.',
                    fr: "Unité d'ordre municipal. Faire baisser la tension, sans blesser personne.",
                    en: 'Municipal order unit. Bring the tension down without hurting anyone.' },
  goal:           { he: 'התקהלויות מתעוררות ברחבי העיר. כל התקהלות עם מתח גבוה מסכנת את הרחוב. אתה מנהל את היחידה: פקודות ומערכים.',
                    fr: "Des attroupements apparaissent dans la ville. Chaque attroupement à tension haute met la rue en danger. Tu diriges l'unité : ordres et formations.",
                    en: 'Crowds gather across the city. Any gathering at high tension puts the street at risk. You run the unit: orders and formations.' },
  helpMoveTitle:  { he: 'תנועה', fr: 'Se déplacer', en: 'Movement' },
  helpMove:       { he: 'ZQSD / WASD, והעכבר להסתכל. לחיצה על המסך נועלת את המצלמה, ESC משחרר.',
                    fr: 'ZQSD / WASD et la souris pour regarder. Un clic capture la souris, ESC la libère.',
                    en: 'ZQSD / WASD and the mouse to look. A click locks the pointer, ESC releases it.' },
  helpOrdersTitle:{ he: 'פקודות ומערכים', fr: 'Ordres et formations', en: 'Orders and formations' },
  helpOrders:     { he: '1-3 פקודות (פיזור, הכלה, דיאלוג), 4-6 מערכים (קו, מעגל, נסיגה). הפקודה פועלת על ההתקהלות הקרובה.',
                    fr: "1-3 ordres (disperser, contenir, dialoguer), 4-6 formations (ligne, cordon, retrait). L'ordre agit sur l'attroupement le plus proche.",
                    en: '1-3 orders (disperse, contain, dialogue), 4-6 formations (line, cordon, retreat). Orders act on the nearest gathering.' },
  helpTouchTitle: { he: 'בטלפון', fr: 'Sur téléphone', en: 'On phone' },
  helpTouch:      { he: "ג'ויסטיק משמאל לתנועה, גרירה על המסך להסתכל, אותם כפתורים למטה.",
                    fr: 'Joystick à gauche pour marcher, glisse sur l\'écran pour regarder, mêmes boutons en bas.',
                    en: 'Joystick on the left to walk, drag the screen to look, same buttons at the bottom.' },
  start:          { he: 'התחל משחק', fr: 'Commencer', en: 'Start' },
  disclaimer:     { he: 'משחק בדיוני, ללא קשר למשטרת ישראל או לכל מוסד.',
                    fr: "Jeu de fiction, sans lien avec la police israélienne ni avec aucune institution.",
                    en: 'Work of fiction, not linked to the Israeli police or any institution.' },
  score:          { he: 'ניקוד', fr: 'Score', en: 'Score' },
  best:           { he: 'שיא', fr: 'Record', en: 'Best' },
  clock:          { he: 'זמן', fr: 'Temps', en: 'Time' },
  tension:        { he: 'מתח', fr: 'Tension', en: 'Tension' },
  orders:         { he: 'פקודות', fr: 'Ordres', en: 'Orders' },
  formations:     { he: 'מערכים', fr: 'Formations', en: 'Formations' },
  orderDisperse:  { he: 'פיזור', fr: 'Disperser', en: 'Disperse' },
  orderContain:   { he: 'הכלה', fr: 'Contenir', en: 'Contain' },
  orderTalk:      { he: 'דיאלוג', fr: 'Dialoguer', en: 'Dialogue' },
  formLine:       { he: 'קו', fr: 'Ligne', en: 'Line' },
  formCordon:     { he: 'מעגל', fr: 'Cordon', en: 'Cordon' },
  formRetreat:    { he: 'נסיגה', fr: 'Retrait', en: 'Withdraw' },
  loc_jaffa:      { he: 'צומת יפו', fr: 'Carrefour Jaffa', en: 'Jaffa Junction' },
  loc_mahane:     { he: 'שוק מחנה יהודה', fr: 'Mahane Yehuda', en: 'Mahane Yehuda' },
  loc_zion:       { he: 'כיכר ציון', fr: 'Place Sion', en: 'Zion Square' },
  loc_gate:       { he: 'שער יפו', fr: 'Porte de Jaffa', en: 'Jaffa Gate' },
  loc_tram:       { he: 'תחנת הרכבת הקלה', fr: 'Arrêt du tram', en: 'Tram stop' },
  loc_street:     { he: 'רחוב יפו', fr: 'Rue Jaffa', en: 'Jaffa Road' },
  loc_wall:       { he: 'החומות', fr: 'Les remparts', en: 'The walls' },
  msgNew:         { he: 'התקהלות חדשה', fr: 'Nouvel attroupement', en: 'New gathering' },
  msgDisperse:    { he: 'הקהל מתפזר', fr: 'Le groupe se disperse', en: 'The crowd scatters' },
  msgContain:     { he: 'האזור נסגר', fr: 'La zone est contenue', en: 'The area is contained' },
  msgTalk:        { he: 'מו"מ מתחיל', fr: 'Le dialogue commence', en: 'Dialogue starts' },
  msgCalm:        { he: 'ההתקהלות נרגעה', fr: "L'attroupement s'est calmé", en: 'The gathering calmed down' },
  msgResolved:    { he: 'טופל. +150', fr: 'Réglé. +150', en: 'Resolved. +150' },
  msgIncident:    { he: 'אירוע! המתח הגיע לשיא', fr: 'Incident ! La tension a explosé', en: 'Incident! Tension blew up' },
  msgFormation:   { he: 'מערך', fr: 'Formation', en: 'Formation' },
  msgNoTarget:    { he: 'אין התקהלות בקרבת מקום', fr: 'Aucun attroupement à portée', en: 'No gathering in range' },
  msgTooFar:      { he: 'קרוב מדי? לא. תתקדם לשם', fr: "Trop loin, avance vers l'attroupement", en: 'Too far, move closer' },
  msgCooldown:    { he: 'בטעינה', fr: 'En recharge', en: 'Recharging' },
  msgTalkMove:    { he: 'דיאלוג דורש לעמוד במקום', fr: 'Le dialogue demande de rester sur place', en: 'Dialogue needs you to stand still' },
  crowd:          { he: 'קהל', fr: 'Foule', en: 'Crowd' },
  waves:          { he: 'התקהלויות', fr: 'Attroupements', en: 'Gatherings' },
  paused:         { he: 'מושהה', fr: 'En pause', en: 'Paused' }
};

let lang = 'he';

export function setLang(l) {
  if (!STR.gameTitle[l]) l = 'he';
  lang = l;
  document.documentElement.lang = l;
  document.documentElement.dir = l === 'he' ? 'rtl' : 'ltr';
  try { localStorage.setItem('jsim_lang', l); } catch (e) {}
  applyI18n();
}

export function getLang() { return lang; }

export function t(key, fallback) {
  const row = STR[key];
  if (!row) return fallback || key;
  return row[lang] || row.he || fallback || key;
}

export function applyI18n() {
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const k = el.getAttribute('data-i18n');
    const v = t(k);
    if (v) el.textContent = v;
  });
  const title = t('gameTitle');
  document.title = lang === 'he' ? `${title} — Jérusalem Simulator` : `${title} — סימולטור ירושלים`;
}

export function detectLang() {
  let saved = null;
  try { saved = localStorage.getItem('jsim_lang'); } catch (e) {}
  if (saved && STR.gameTitle[saved]) return saved;
  const nav = (navigator.language || 'he').slice(0, 2).toLowerCase();
  if (nav === 'fr') return 'fr';
  return 'he'; // hébreu par défaut, anglais au sélecteur
}
