import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "./api";
import Auth from "./Auth";
import CardHolder from "./CardHolder";
import Owner from "./Owner";
import { Board, InstallBanner, ToastProvider } from "./ui";

function Shell() {
  const { t, i18n } = useTranslation();
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [shopName, setShopName] = useState("");
  const onShop = useCallback((n) => setShopName(n), []);

  useEffect(() => { api.restore().then((u) => { setUser(u); setReady(true); }); }, []);
  useEffect(() => { document.documentElement.lang = i18n.language; }, [i18n.language]);

  const toggleLang = () => {
    const next = i18n.language === "ta" ? "en" : "ta";
    i18n.changeLanguage(next);
    try { localStorage.setItem("rt_lang", next); } catch { /* ignore */ }
  };
  const logout = () => { api.logout(); setUser(null); setShopName(""); };

  if (!ready) return <main><p className="note">{t("loading")}</p></main>;

  let body;
  if (showAuth && !user) body = <Auth onDone={(u) => { setUser(u); setShowAuth(false); }} onCancel={() => setShowAuth(false)} />;
  else if (user?.role === "owner") body = <Owner user={user} onShop={onShop} />;
  else if (user?.role === "admin") body = <p className="panel">{t("adminNote")}</p>;
  else body = <CardHolder user={user} needLogin={() => setShowAuth(true)} onShop={onShop} />;

  return (
    <main>
      <Board small={t("title")} name={shopName} onLang={toggleLang} langLabel={i18n.language === "ta" ? "A" : "த"} />
      <InstallBanner t={t} />
      <div className="topbar">
        {user ? <span>{t("hi", { name: user.username })} ({user.role === "owner" ? t("ow") : t("ch")})</span> : <span />}
        {user ? <button className="btn" onClick={logout}>{t("logout")}</button>
              : !showAuth && <button className="btn" onClick={() => setShowAuth(true)}>{t("login")}</button>}
      </div>
      {body}
    </main>
  );
}

export default function App() {
  return <ToastProvider><Shell /></ToastProvider>;
}
