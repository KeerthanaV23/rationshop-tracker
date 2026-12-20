import { useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "./api";

export default function Auth({ onDone, onCancel }) {
  const { t } = useTranslation();
  const [mode, setMode] = useState("login");
  const [role, setRole] = useState("card_holder");
  const [f, setF] = useState({ username: "", password: "", phone: "", shop_name_en: "", shop_name_ta: "", shop_area: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setErr(""); setBusy(true);
    try {
      if (mode === "register") {
        const payload = { username: f.username, password: f.password, phone: f.phone, role };
        if (role === "owner") Object.assign(payload, { shop_name_en: f.shop_name_en, shop_name_ta: f.shop_name_ta, shop_area: f.shop_area });
        await api.register(payload);
      }
      onDone(await api.login(f.username, f.password));
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  }

  return (
    <form className="panel" onSubmit={submit}>
      <h2>{mode === "login" ? t("login") : t("register")}</h2>
      {mode === "register" && (
        <div className="tabs">
          <button type="button" className={role === "card_holder" ? "on" : ""} onClick={() => setRole("card_holder")}>{t("asHolder")}</button>
          <button type="button" className={role === "owner" ? "on" : ""} onClick={() => setRole("owner")}>{t("asOwner")}</button>
        </div>
      )}
      <input placeholder={t("username")} value={f.username} onChange={set("username")} autoCapitalize="none" required />
      <input placeholder={t("password")} type="password" value={f.password} onChange={set("password")} required />
      {mode === "register" && <input placeholder={t("phone")} value={f.phone} onChange={set("phone")} inputMode="tel" />}
      {mode === "register" && role === "owner" && (
        <>
          <input placeholder={t("shopEn")} value={f.shop_name_en} onChange={set("shop_name_en")} required />
          <input placeholder={t("shopTa")} value={f.shop_name_ta} onChange={set("shop_name_ta")} required />
          <input placeholder={t("area")} value={f.shop_area} onChange={set("shop_area")} required />
        </>
      )}
      {err && <p className="err">{err}</p>}
      <button className="btn big" disabled={busy}>{mode === "login" ? t("login") : t("register")}</button>
      <p className="note"><button type="button" onClick={() => { setErr(""); setMode(mode === "login" ? "register" : "login"); }}>{mode === "login" ? t("noAcc") : t("haveAcc")}</button></p>
      <p className="note"><button type="button" onClick={onCancel}>{t("guest")}</button></p>
    </form>
  );
}
