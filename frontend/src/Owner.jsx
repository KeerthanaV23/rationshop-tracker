import { useCallback, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { api } from "./api";
import { ITEMS, Icon, Lamps, Led, Live, Meter, STAMP, Skeleton, Tiles, itemName, pct, useInterval, useToast } from "./ui";

export default function Owner({ user, onShop }) {
  const { t, i18n } = useTranslation();
  const lang = i18n.language;
  const toast = useToast();
  const [shop, setShop] = useState(null);
  const [vals, setVals] = useState({});
  const [at, setAt] = useState(null);
  const approved = user.shop_approved;

  const load = useCallback(async () => {
    if (!approved) return;
    try { setShop(await api.shop(user.shop_id)); setAt(Date.now()); } catch (e) { toast(e.message); }
  }, [approved, user.shop_id, toast]);
  useEffect(() => { load(); }, [load]);
  useInterval(load, 8000);
  useEffect(() => { if (shop) onShop(shop[`name_${lang}`]); }, [shop, lang, onShop]);

  if (!approved) return <p className="panel">{t("pending")}</p>;
  if (!shop) return <Skeleton />;

  const q = shop.queue;
  const act = (fn) => async () => { try { await fn(); await load(); } catch (e) { toast(e.message); } };
  const lowCount = shop.stock.filter((s) => s.status !== "ok").length;

  return (
    <div className="rise">
      <Led n={q.now_serving} label={t("now")} />
      <Live at={at} t={t} />
      <Lamps level={q.level} label={t("q")} onPick={(l) => act(() => api.setLevel(shop.id, l))()} names={{ low: t("low"), medium: t("medium"), high: t("high") }} />
      <button className="btn big" onClick={act(async () => {
        if (q.now_serving >= q.last_token) toast(t("none")); else await api.callNext(shop.id);
      })}>{t("next")} ({q.last_token - q.now_serving})</button>

      <Tiles items={[["lo", q.last_token - q.now_serving, t("waiting")], ["ok", q.now_serving, t("served")], ["no", lowCount, t("lowItems")]]} />

      <section className="ledger">
        <h2>{t("stock")}</h2>
        {ITEMS.map((it, idx) => {
          const s = shop.stock.find((x) => x.item === it[0]);
          if (!s) return null;
          const [cls, key] = STAMP[s.status];
          const cur = parseInt(vals[it[0]] ?? s.quantity, 10) || 0;
          const setV = (v) => setVals({ ...vals, [it[0]]: Math.max(0, v) });
          return (
            <div className="e" key={it[0]}>
              <div className="l"><Icon name={it[0]} /><span>{itemName(it, lang)}</span><u /><span key={s.status} className={`stamp ${cls}`} style={{ margin: 0, animationDelay: `${idx * 70}ms` }}>{t(key)}</span></div>
              <Meter value={pct(s)} status={s.status} />
              <div className="ctl">
                <input type="number" min="0" aria-label={it[2]} value={vals[it[0]] ?? s.quantity} onChange={(e) => setVals({ ...vals, [it[0]]: e.target.value })} />
                <button className="btn" onClick={act(async () => {
                  const r = await api.setStock(shop.id, it[0], cur);
                  setVals(({ [it[0]]: _drop, ...rest }) => rest);
                  toast(r.notified ? t("sent", { n: r.notified }) : t("saved"));
                })}>{t("upd")}</button>
              </div>
              <div className="quick">
                <button onClick={() => setV(0)}>0</button>
                <button onClick={() => setV(cur + 10)}>+10</button>
                <button onClick={() => setV(cur + 50)}>+50</button>
                <button onClick={() => setV(s.capacity)}>{t("full")}</button>
              </div>
            </div>
          );
        })}
      </section>
      <p className="note"><button onClick={act(() => api.resetQueue(shop.id))}>{t("reset")}</button></p>
    </div>
  );
}
