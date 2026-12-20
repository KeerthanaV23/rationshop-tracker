import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import "./i18n";
import App from "./App";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;

const shops = [{
  id: 1, name_ta: "அண்ணா நகர் கடை", name_en: "Anna Nagar Shop", area: "Anna Nagar",
  queue: { level: "medium", now_serving: 12, last_token: 18 },
  stock: [
    { item: "rice", quantity: 420, capacity: 500, status: "ok" },
    { item: "wheat", quantity: 0, capacity: 200, status: "out" },
  ],
}];

let root, box;
beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("fetch", vi.fn(async () => ({ ok: true, status: 200, json: async () => shops })));
  box = document.createElement("div");
  document.body.appendChild(box);
});
afterEach(() => { act(() => root.unmount()); box.remove(); vi.unstubAllGlobals(); });

test("guest sees live shop, queue and stock stamps", async () => {
  root = createRoot(box);
  await act(async () => { root.render(<App />); });
  await act(async () => {});
  const text = box.textContent;
  expect(text).toContain("அண்ணா நகர் கடை");
  expect(text).toContain("012");          // now serving, LED style
  expect(text).toContain("420 kg");
  expect(text).toContain("இல்லை");        // out-of-stock stamp (wheat)
});

function mockApi(user, tokens = []) {
  localStorage.setItem("rt_auth", JSON.stringify({ access: "a", refresh: "r" }));
  vi.stubGlobal("fetch", vi.fn(async (url) => {
    const u = String(url);
    const body = u.endsWith("/me/") ? user : u.endsWith("/me/tokens/") ? tokens : u.endsWith("/me/alerts/") ? [] : u.match(/\/shops\/1\/$/) ? shops[0] : shops;
    return { ok: true, status: 200, json: async () => body };
  }));
}

test("card holder with a token sees people ahead and wait time", async () => {
  mockApi({ id: 5, username: "demo_user", role: "card_holder" }, [{ id: 1, shop: 1, number: 19 }]);
  root = createRoot(box);
  await act(async () => { root.render(<App />); });
  await act(async () => {});
  const text = box.textContent;
  expect(text).toContain("No. 19");
  expect(text).toContain("உங்களுக்கு முன் 6 பேர்");   // 19 - 12 - 1 ahead
  expect(text).toContain("21 நிமிடம்");                // (19 - 12) * 3 minutes
  expect(box.querySelectorAll(".ppl .p").length).toBe(6);
});

test("owner sees dashboard tiles and quick stock buttons", async () => {
  mockApi({ id: 2, username: "owner1", role: "owner", shop_id: 1, shop_approved: true });
  root = createRoot(box);
  await act(async () => { root.render(<App />); });
  await act(async () => {});
  expect(box.querySelectorAll(".tile").length).toBe(3);
  expect(box.querySelectorAll(".quick").length).toBe(2);   // one row per stock item in the mock
  expect(box.textContent).toContain("+50");
});
