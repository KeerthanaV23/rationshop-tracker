import i18n from "i18next";
import { initReactI18next } from "react-i18next";

const ta = {
  title: "நியாய விலைக் கடை", ch: "அட்டைதாரர்", ow: "உரிமையாளர்", now: "இப்போது அழைப்பது", q: "வரிசை",
  low: "குறைவு", medium: "நடுத்தரம்", high: "அதிகம்", get: "டோக்கன் எடு", my: "என் டோக்கன்",
  wait: "காத்திருப்பு சுமார் {{n}} நிமிடம்", turn: "உங்கள் முறை வந்துவிட்டது", stock: "இருப்புப் பதிவேடு",
  ok: "உள்ளது", lo: "குறைவு", no: "இல்லை", alert: "வந்தால் தெரிவி", alerted: "தெரிவிக்கப்படும்",
  upd: "பதிவு", next: "அடுத்த டோக்கன் அழை", saved: "இருப்பு பதிவு செய்யப்பட்டது",
  sent: "{{n}} அட்டைதாரர்களுக்கு செய்தி அனுப்பப்பட்டது", none: "அழைக்க யாரும் இல்லை", left: "மீதம்",
  login: "உள்நுழை", logout: "வெளியேறு", register: "பதிவு செய்", username: "பயனர் பெயர்", password: "கடவுச்சொல்",
  phone: "தொலைபேசி எண் (+91...)", guest: "உள்நுழையாமல் பார்க்க", loginFirst: "தொடர உள்நுழையவும்",
  noAcc: "புதிய கணக்கு உருவாக்கு", haveAcc: "ஏற்கெனவே கணக்கு உள்ளதா? உள்நுழை", asHolder: "அட்டைதாரர்",
  asOwner: "கடை உரிமையாளர்", shopEn: "கடை பெயர் (English)", shopTa: "கடை பெயர் (தமிழ்)", area: "பகுதி",
  pending: "உங்கள் கடை நிர்வாகியின் அனுமதிக்காகக் காத்திருக்கிறது.",
  adminNote: "நிர்வாகிகள் /admin பக்கத்தைப் பயன்படுத்தவும்.", loading: "ஏற்றுகிறது…",
  reset: "புதிய நாள் தொடங்கு", complain: "புகார்", complainPh: "கடை பற்றிய புகாரை எழுதுங்கள்",
  complainSend: "புகார் அனுப்பு", complainSent: "புகார் பதிவு செய்யப்பட்டது", noShops: "கடைகள் இல்லை",
  hi: "வணக்கம், {{name}}",
};
const en = {
  title: "Fair Price Shop", ch: "Card holder", ow: "Owner", now: "Now serving", q: "Queue",
  low: "Low", medium: "Medium", high: "High", get: "Get token", my: "My token",
  wait: "Wait about {{n}} min", turn: "It is your turn", stock: "Stock register",
  ok: "In stock", lo: "Low", no: "Out", alert: "Alert me", alerted: "You will be alerted",
  upd: "Record", next: "Call next token", saved: "Stock recorded",
  sent: "Alert sent to {{n}} card holders", none: "No one waiting", left: "left",
  login: "Log in", logout: "Log out", register: "Register", username: "Username", password: "Password",
  phone: "Phone (+91...)", guest: "Browse without logging in", loginFirst: "Please log in to continue",
  noAcc: "Create a new account", haveAcc: "Already have an account? Log in", asHolder: "Card holder",
  asOwner: "Shop owner", shopEn: "Shop name (English)", shopTa: "Shop name (Tamil)", area: "Area",
  pending: "Your shop is waiting for admin approval.",
  adminNote: "Admins, please use the /admin page.", loading: "Loading…",
  reset: "Start a new day", complain: "Complaint", complainPh: "Describe the problem with this shop",
  complainSend: "Send complaint", complainSent: "Complaint recorded", noShops: "No shops yet",
  hi: "Hello, {{name}}",
};

Object.assign(ta, {
  live: "நேரலை", updated: "{{n}} வினாடிக்கு முன் புதுப்பிப்பு", ahead: "உங்களுக்கு முன் {{n}} பேர்",
  installApp: "செயலியாக நிறுவு", iosHint: "iPhone: Share (பகிர்) தட்டி, Add to Home Screen தேர்வு செய்யவும்",
  waiting: "காத்திருப்பு", served: "முடிந்தது", lowItems: "குறைவு / இல்லை", full: "முழுதும்", dismiss: "மூடு",
});
Object.assign(en, {
  live: "Live", updated: "updated {{n}}s ago", ahead: "{{n}} people ahead of you",
  installApp: "Install app", iosHint: "iPhone: tap Share, then Add to Home Screen",
  waiting: "Waiting", served: "Served", lowItems: "Low / out", full: "Full", dismiss: "Close",
});

let saved = "ta";
try { saved = localStorage.getItem("rt_lang") || "ta"; } catch { /* ignore */ }

i18n.use(initReactI18next).init({
  resources: { ta: { translation: ta }, en: { translation: en } },
  lng: saved,
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export default i18n;
