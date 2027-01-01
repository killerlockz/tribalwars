import { useCallback, useEffect, useState } from "react";
import { api } from "../api";
import { hashOf } from "../lib/nav";

/* Profile > Inventory and Daily Bonus. Uses the original TWLan item and village-bonus artwork where it matches the item. */

const MODES = [
  ["inventory", "Инвентарь"],
  ["daily", "Ежедневный бонус"],
];
const SLOTS = 20;
const ITEM_ART = {
  WELCOME: "/graphic/items/3006.png",
  RES_1: "/graphic/resources.png",
  RES_5: "/graphic/resources.png",
  RES_10: "/graphic/resources.png",
  RES_25: "/graphic/resources.png",
  BOOST_POP: "/graphic/bonus/farm.png",
  BOOST_WOOD: "/graphic/bonus/wood.png",
  BOOST_CLAY: "/graphic/bonus/stone.png",
  BOOST_IRON: "/graphic/bonus/iron.png",
  BOOST_ALL: "/graphic/bonus/all.png",
  BOOST_BARRACKS: "/graphic/bonus/barracks.png",
  BOOST_STABLE: "/graphic/bonus/stable.png",
  BOOST_WORKSHOP: "/graphic/bonus/garage.png",
  BOOST_STORAGE: "/graphic/bonus/storage.png",
};

function ItemImage({ item, size = 92 }) {
  const src = ITEM_ART[item?.code] ?? (item?.category === "Наборы ресурсов"
    ? "/graphic/resources.png"
    : "/graphic/items/placeholder.png");
  return <img src={src} alt={item?.name ?? "Предмет"} width={size} height={size} style={{ objectFit: "contain" }} />;
}

function ItemIcon({ item, size = 92 }) {
  return (
    <span className="inv-icon" style={{ width: size, height: size, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>
      <ItemImage item={item} size={size - 8} />
    </span>
  );
}

function ItemInfo({ item, amount }) {
  return (
    <>
      <tr>
        <td>
          <span style={{ float: "right" }}><ItemImage item={item} size={60} /></span>
          <b>{item.name}</b>
          <br />
          Предмет инвентаря
          <br />
          {item.category}
          {amount != null && (
            <>
              <br />
              В наличии: {amount}
            </>
          )}
        </td>
      </tr>
      <tr>
        <td style={{ whiteSpace: "pre-line" }}>{item.text}</td>
      </tr>
    </>
  );
}

function Inventory({ onChanged }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [changes, setChanges] = useState(null);

  useEffect(() => {
    api.inventory().then(setData).catch((e) => setError(e.message));
  }, []);

  const select = (item) => {
    setSelected(item.code);
    if (item.fresh) api.inventorySeen(item.code).then((d) => { setData(d); onChanged(); }).catch(() => {});
  };
  const use = (code) =>
    api.inventoryUse(code).then((d) => { setData(d); setError(null); onChanged(); }).catch((e) => setError(e.message));
  const toggleChanges = (e) => {
    e.preventDefault();
    if (changes) setChanges(null);
    else api.inventoryChanges().then(setChanges).catch((err) => setError(err.message));
  };

  if (!data) return error ? <div className="error_box">{error}</div> : null;
  const shown = data.items.filter((i) => (!category || i.category === category) && i.name.toLowerCase().includes(search.toLowerCase()));
  const item = data.items.find((i) => i.code === selected);
  return (
    <>
      {error && <div className="error_box">{error}</div>}
      <table className="vis" style={{ marginBottom: 8 }}>
        <tbody>
          <tr>
            <td>
              <select value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">Все предметы</option>
                {data.categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>{" "}
              <input type="text" placeholder="Начните вводить текст для поиска..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </td>
          </tr>
        </tbody>
      </table>
      <div className="inv-layout">
        <div>
          <div className="inv-grid">
            {Array.from({ length: Math.max(SLOTS, Math.ceil(shown.length / 5) * 5) }, (_, n) => {
              const i = shown[n];
              return (
                <div key={i?.code ?? "empty" + n} className={"inv-slot" + (i && i.code === selected ? " selected" : "")} onClick={i ? () => select(i) : undefined}>
                  {i && (
                    <>
                      <ItemIcon item={i} />
                      {i.fresh && <span className="inv-new">Новое</span>}
                      {i.amount > 1 && <span className="inv-amount">{i.amount}</span>}
                    </>
                  )}
                </div>
              );
            })}
          </div>
          <a href={hashOf("inventory")} onClick={toggleChanges}>
            <b>Посмотреть последние изменения</b>
          </a>
          {changes && (
            <table className="vis" style={{ marginTop: 4 }}>
              <tbody>
                <tr>
                  <th>Дата</th>
                  <th>Предмет</th>
                  <th>Изменение</th>
                  <th>Причина</th>
                </tr>
                {changes.map((c, n) => (
                  <tr key={n}>
                    <td>{new Date(c.at).toLocaleString("ru-RU")}</td>
                    <td>{c.name}</td>
                    <td>{c.delta > 0 ? "+" + c.delta : c.delta}</td>
                    <td>{c.reason}</td>
                  </tr>
                ))}
                {changes.length === 0 && (
                  <tr>
                    <td colSpan={4}>Пока нет изменений.</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
        {item && (
          <table className="vis inv-detail">
            <tbody>
              <ItemInfo item={item} amount={item.amount} />
              <tr>
                <td>
                  <a href="#" className="btn" onClick={(e) => { e.preventDefault(); use(item.code); }}>
                    Использовать
                  </a>
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}

function DailyBonus({ onChanged }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [got, setGot] = useState(null);
  const load = useCallback(() => api.dailyBonus().then(setData).catch((e) => setError(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const open = (day) =>
    api.openChest(day).then((item) => { setGot(item); setError(null); load(); onChanged(); }).catch((e) => setError(e.message));

  if (!data) return error ? <div className="error_box">{error}</div> : null;
  const [y, m, d] = data.resetsOn.split("-");
  return (
    <div style={{ textAlign: "center" }}>
      <h3>Ежедневная награда за вход</h3>
      <p>Сброс наград: {d}.{m}.{y}</p>
      {error && <div className="error_box">{error}</div>}
      {got && (
        <div className="info_box">
          Вы получили: <b>{got.name}</b>. Предмет находится в разделе <a href={hashOf("inventory")}>инвентаря</a>.
        </div>
      )}
      <div className="daily-grid">
        {data.chests.map((c) => (
          <div key={c.day} className={"daily-chest" + (c.day === 9 ? " gold" : "") + (c.opened ? " opened" : "")} tabIndex={0} role="group" aria-label={`Награда за день ${c.day}: ${c.item.name}`}>
            <span className="daily-day">{c.day}</span>
            <img src="/graphic/items/3006.png" alt="Сундук с наградой" width={92} height={92} />
            {c.opened && <span className="daily-state">Получено</span>}
            {!c.opened && c.unlocked && (
              <a href="#" className="btn daily-open" onClick={(e) => { e.preventDefault(); open(c.day); }}>
                Открыть
              </a>
            )}
            <table className="vis daily-tip">
              <tbody>
                <ItemInfo item={{ ...c.item, name: (c.amount > 1 ? c.amount + "× " : "") + c.item.name }} />
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  );
}

export function InventoryScreen({ mode, go, onChanged }) {
  const current = mode === "daily" ? "daily" : "inventory";
  return (
    <>
      <h2>Профиль</h2>
      <table className="vis modemenu" style={{ marginBottom: 10 }}>
        <tbody>
          <tr>
            {MODES.map(([m, label]) => (
              <td key={m} className={m === current ? "selected" : undefined} style={{ minWidth: 80 }}>
                <a href={hashOf("inventory:" + m)} onClick={(e) => go(e, "inventory:" + m)}>
                  {label}
                </a>
              </td>
            ))}
          </tr>
        </tbody>
      </table>
      {current === "daily" ? <DailyBonus onChanged={onChanged} /> : <Inventory onChanged={onChanged} />}
    </>
  );
}
