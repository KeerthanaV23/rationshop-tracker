import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";

export const ITEMS = [
  ["rice", "அரிசி", "Rice", "kg"],
  ["sugar", "சர்க்கரை", "Sugar", "kg"],
  ["wheat", "கோதுமை", "Wheat", "kg"],
  ["dal", "துவரம் பருப்பு", "Toor dal", "kg"],
  ["oil", "பாமாயில்", "Palm oil", "L"],
];
export const itemName = (it, lang) => (lang === "ta" ? it[1] : it[2]);
// API status -> stamp css class and translation key
export const STAMP = { ok: ["ok", "ok"], low: ["lo", "lo"], out: ["no", "no"] };
export const pct = (s) => Math.min(100, Math.round((s.quantity / Math.max(1, s.capacity)) * 100));

const ToastCtx = createContext(() => {});
export function ToastProvider({ children }) {
  const [msg, setMsg] = useState("");
  const timer = useRef();
  const show = useCallback((m) => {
    setMsg(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(""), 2800);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && <div id="toast" role="status">{msg}</div>}
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

export function useInterval(fn, ms) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    const id = setInterval(() => ref.current(), ms);
    return () => clearInterval(id);
  }, [ms]);
}

// Each digit remounts when it changes, so the CSS "roll" animation plays like a real token display.
export function Led({ n, label }) {
  return (
    <div className="led">
      <span>{label}</span>
      <div>{String(n ?? 0).padStart(3, "0").split("").map((d, i) => <i className="d" key={`${i}${d}`}>{d}</i>)}</div>
    </div>
  );
}

export function Live({ at, t }) {
  const [, tick] = useState(0);
  useInterval(() => tick((x) => x + 1), 1000);
  if (!at) return null;
  const s = Math.max(0, Math.round((Date.now() - at) / 1000));
  return <div className="live"><span className="dot" />{t("live")} · {t("updated", { n: s })}</div>;
}

export function Lamps({ level, label, onPick, names }) {
  const count = { low: 1, medium: 2, high: 3 }[level] || 1;
  return (
    <>
      <div className="lamps">
        {["low", "medium", "high"].map((l, i) => {
          const cls = `lamp${i < count ? ` on ${level}` : ""}`;
          return onPick
            ? <button key={l} className={cls} onClick={() => onPick(l)} aria-label={names[l]} />
            : <span key={l} className={cls} />;
        })}
      </div>
      <div className="lvtxt">{label}: {names[level]}</div>
    </>
  );
}

export const Meter = ({ value, status }) => (
  <div className="meter" aria-hidden="true"><i className={status} style={{ width: `${value}%` }} /></div>
);

export function People({ n }) {
  const shown = Math.min(n, 8);
  return (
    <div className="ppl" aria-hidden="true">
      {Array.from({ length: shown }, (_, i) => <span className="p" key={i} style={{ animationDelay: `${i * 0.15}s` }} />)}
      {n > shown && <span className="p more">+{n - shown}</span>}
    </div>
  );
}

export const Skeleton = () => (<><div className="skel" style={{ height: 40 }} /><div className="skel" style={{ height: 110 }} /><div className="skel" style={{ height: 220 }} /></>);

export function Tiles({ items }) {
  return (
    <div className="tiles">
      {items.map(([cls, n, label]) => <div key={label} className={`tile ${cls}`}><b>{n}</b><span>{label}</span></div>)}
    </div>
  );
}

export function InstallBanner({ t }) {
  const [ev, setEv] = useState(null);
  const [hide, setHide] = useState(false);
  useEffect(() => {
    const h = (e) => { e.preventDefault(); setEv(e); };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  const standalone = (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) || window.navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  if (hide || standalone || (!ev && !ios)) return null;
  return (
    <div className="install" role="note">
      {ev
        ? <button className="btn" onClick={async () => { ev.prompt(); await ev.userChoice; setEv(null); }}>{t("installApp")}</button>
        : <span>{t("iosHint")}</span>}
      <button className="x" aria-label={t("dismiss")} onClick={() => setHide(true)}>×</button>
    </div>
  );
}

export function Scene() {
  return (
    <svg viewBox="0 0 300 112" role="img" aria-label="Ration shop with a queue">
      <rect x="0" y="100" width="300" height="12" fill="#0d1740" />
      <rect x="60" y="34" width="130" height="66" fill="#d9e8c8" />
      <rect x="84" y="10" width="82" height="16" fill="#c1121f" />
      <text x="125" y="22" fontSize="9.5" fontWeight="800" textAnchor="middle" fill="#fff" fontFamily="Anek Tamil,sans-serif">நியாய விலைக் கடை</text>
      <rect x="55" y="30" width="140" height="16" fill="#ffb703" />
      {[62, 90, 118, 146, 174].map((x) => <rect key={x} x={x} y="30" width="14" height="16" fill="#fff" />)}
      <rect x="76" y="54" width="98" height="34" fill="#14213d" />
      <circle cx="125" cy="67" r="7" fill="#e0a96d" />
      <rect x="114" y="75" width="22" height="13" rx="5" fill="#ffb703" />
      <rect x="70" y="86" width="110" height="8" fill="#8b5a2b" />
      <path d="M14 100V78q0-9 11-9t11 9v22z" fill="#e8d9a8" />
      <rect x="19" y="65" width="12" height="5" fill="#8b5a2b" />
      <path d="M32 100V82q0-8 10-8t10 8v18z" fill="#d2bf86" />
      {[[218, "#ef3340", "0s"], [244, "#fff", ".3s"], [270, "#2fbf71", ".6s"]].map(([x, c, d]) => (
        <g className="person" key={x} style={{ animationDelay: d }}>
          <circle cx={x} cy="72" r="6" fill="#e0a96d" />
          <rect x={x - 9} y="79" width="18" height="21" rx="8" fill={c} />
        </g>
      ))}
    </svg>
  );
}

const S = { width: 28, height: 28, viewBox: "0 0 24 24" };
const ICONS = {
  rice: (<svg {...S}><path d="M5 22V9q0-4 7-4t7 4v13z" fill="#e8d9a8" stroke="currentColor" strokeWidth="1.5" /><rect x="8" y="3" width="8" height="3" fill="#8b5a2b" /><path d="M9 14h6M9 17h6" stroke="currentColor" strokeWidth="1.2" /></svg>),
  sugar: (<svg {...S}><rect x="5" y="5" width="14" height="17" rx="1" fill="#fff" stroke="currentColor" strokeWidth="1.5" /><path d="M5 8h14" stroke="currentColor" strokeWidth="1.2" /><circle cx="9" cy="14" r="1.3" fill="#4a6fd8" /><circle cx="14" cy="12" r="1.3" fill="#4a6fd8" /><circle cx="14" cy="18" r="1.3" fill="#4a6fd8" /></svg>),
  wheat: (<svg {...S}><path d="M12 23V6" stroke="currentColor" strokeWidth="1.5" /><g fill="#d9a521" stroke="currentColor" strokeWidth="1"><ellipse cx="9" cy="10" rx="2" ry="3.5" transform="rotate(-25 9 10)" /><ellipse cx="15" cy="10" rx="2" ry="3.5" transform="rotate(25 15 10)" /><ellipse cx="9" cy="16" rx="2" ry="3.5" transform="rotate(-25 9 16)" /><ellipse cx="15" cy="16" rx="2" ry="3.5" transform="rotate(25 15 16)" /><ellipse cx="12" cy="4.5" rx="2" ry="3" /></g></svg>),
  dal: (<svg {...S}><ellipse cx="12" cy="11" rx="7.5" ry="3.5" fill="#f2b01e" stroke="currentColor" strokeWidth="1.2" /><path d="M3 12h18a9 9 0 0 1-18 0z" fill="#b5402a" stroke="currentColor" strokeWidth="1.5" /></svg>),
  oil: (<svg {...S}><path d="M6 8h12l1 14H5z" fill="#ffcf3a" stroke="currentColor" strokeWidth="1.5" /><rect x="9" y="3" width="6" height="5" fill="#fff" stroke="currentColor" strokeWidth="1.2" /><path d="M12 12c-2 3-2 5 0 5s2-2 0-5z" fill="#c1121f" /></svg>),
};
export const Icon = ({ name }) => <span className="ic">{ICONS[name]}</span>;

export function Board({ small, name, onLang, langLabel, children }) {
  return (
    <header className="board">
      <button className="lang" onClick={onLang} aria-label="Language">{langLabel}</button>
      <small>{small}</small>
      <h1 key={name}>{name || small}</h1>
      <Scene />
      {children}
    </header>
  );
}
