import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "./api";
import { ITEMS, Icon, Lamps, Led, Live, Meter, People, STAMP, Skeleton, Tiles, itemName, pct, useInterval, useToast } from "./ui";

export default function CardHolder({ user, needLogin, onShop }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const toast = useToast();
  const [shops, setShops] = useState(null);
  const [sel, setSel] = useState(0);
  const [tokens, setTokens] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [err, setErr] = useState("");
  const [text, setText] = useState("");
  const [at, setAt] = useState(null);

  const load = useCallback(async () => {
    try {
      setShops(await api.shops());
      if (user) { setTokens(await api.myTokens()); setAlerts(await api.myAlerts()); }
      setErr(""); setAt(Date.now());
    } catch (e) { setErr(e.message); }
  }, [user]);
  useEffect(() => { load(); }, [load]);
  useInterval(load, 8000); // live-ish updates without websockets

  const shop = shops?.[sel];
  const mine = shop ? tokens.find((k) => k.shop === shop.id) : undefined;
  const turnNow = !!(mine && shop.queue.now_serving >= mine.number);
  useEffect(() => { if (shop) onShop(shop[`name_${lang}`]); }, [shop, lang, onShop]);

  // Buzz the phone and show a toast the moment the user's token is reached.
  const prevTurn = useRef(null);
  useEffect(() => {
    if (prevTurn.current === false && turnNow) {
      try { navigator.vibrate?.([200, 100, 200]); } catch { /* not supported */ }
      toast(t("turn"));
    }
    prevTurn.current = mine ? turnNow : null;
  }, [turnNow, mine?.number]); // eslint-disable-line react-hooks/exhaustive-deps

  async function guard(fn) {
    if (!user) return needLogin();
    try { await fn(); await load(); } catch (e) { toast(e.message); }
  }

  if (err && !shops) return <p className="err">{err}</p>;
  if (!shops) return <Skeleton />;
  if (!shop) return <p className="note">{t("noShops")}</p>;

  const q = shop.queue;
  const names = { low: t("low"), medium: t("medium"), high: t("high") };
  const ahead = mine ? Math.max(0, mine.number - q.now_serving - 1) : 0;
  const wait = mine ? Math.max(0, mine.number - q.now_serving) * 3 : 0;
  const subscribed = (item) => alerts.some((a) => a.shop === shop.id && a.item === item);
  const count = (s) => shop.stock.filter((x) => x.status === s).length;

  return (
    <div className="rise">
      {err && <p className="err">{err}</p>}
      <div className="chips" role="tablist">
        {shops.map((s, i) => (
          <button key={s.id} role="tab" aria-selected={i === sel} className={`chip${i === sel ? " on" : ""}`} onClick={() => setSel(i)}>
            <span className={`pip ${s.queue.level}`} /><b>{s[`name_${lang}`]}</b><small>{s.area}</small>
          </button>
        ))}
      </div>
      <Led n={q.now_serving} label={t("now")} />
      <Live at={at} t={t} />
      <Lamps level={q.level} label={t("q")} names={names} />

      {mine ? (
        <div className={`slip${turnNow ? " turn" : ""}`}>
          <span>{t("my")}</span><b>No. {mine.number}</b>
          <span>{turnNow ? t("turn") : t("wait", { n: wait })}</span>
          {!turnNow && ahead > 0 && (<><People n={ahead} /><span className="sub">{t("ahead", { n: ahead })}</span></>)}
        </div>
      ) : (
        <button className="slip get" onClick={() => guard(async () => { await api.takeToken(shop.id); })}>{t("get")}</button>
      )}

      <Tiles items={[["ok", count("ok"), t("ok")], ["lo", count("low"), t("lo")], ["no", count("out"), t("no")]]} />

      <section className="ledger">
        <h2>{t("stock")}</h2>
        {ITEMS.map((it, idx) => {
          const s = shop.stock.find((x) => x.item === it[0]);
          if (!s) return null;
          const [cls, key] = STAMP[s.status];
          return (
            <div className="e" key={it[0]}>
              <div className="l"><Icon name={it[0]} /><span>{itemName(it, lang)}</span><u /><span className="q">{s.quantity} {it[3]}</span></div>
              <Meter value={pct(s)} status={s.status} />
              <span key={s.status} className={`stamp ${cls}`} style={{ animationDelay: `${idx * 70}ms` }}>{t(key)}</span>
              {s.status !== "ok" && (
                <button className="lk" onClick={() => guard(() => api.toggleAlert(shop.id, it[0]))}>
                  {subscribed(it[0]) ? t("alerted") : t("alert")}
                </button>
              )}
            </div>
          );
        })}
      </section>

      {user && (
        <section className="panel">
          <h2>{t("complain")}</h2>
          <textarea rows="3" placeholder={t("complainPh")} value={text} onChange={(e) => setText(e.target.value)} />
          <button className="btn big" disabled={!text.trim()} onClick={async () => {
            try { await api.complain(shop.id, text.trim()); setText(""); toast(t("complainSent")); } catch (e) { toast(e.message); }
          }}>{t("complainSend")}</button>
        </section>
      )}
    </div>
  );
}
