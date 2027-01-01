import { useCallback, useEffect, useRef, useState } from "react";

// load once (and again on reload()); `deps` restart the load
export function useLoad(fn, deps) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const alive = useRef(true);
  const fnRef = useRef(fn);
  fnRef.current = fn;
  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true }));
    return fnRef.current().then(
      (data) => alive.current && setState({ data, error: null, loading: false }),
      (e) => alive.current && setState({ data: null, error: e.message || String(e), loading: false }),
    );
  }, []);
  useEffect(() => {
    alive.current = true;
    load();
    return () => { alive.current = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return { ...state, reload: load };
}

export function fmtBytes(n) {
  if (n == null) return "-";
  if (n < 1024) return n + " байт";
  if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " КБ";
  if (n < 1024 * 1024 * 1024) return (n / 1024 / 1024).toFixed(1) + " МБ";
  return (n / 1024 / 1024 / 1024).toFixed(2) + " ГБ";
}

export function fmtUptime(sec) {
  if (sec == null) return "-";
  const d = Math.floor(sec / 86400), h = Math.floor((sec % 86400) / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  return (d ? d + " дн. " : "") + (d || h ? h + " ч " : "") + m + " мин" + (d || h ? "" : " " + s + " с");
}

export function fmtDate(v) {
  if (!v) return "-";
  const d = new Date(v);
  return isNaN(d) ? String(v) : d.toLocaleString("ru-RU", { dateStyle: "medium", timeStyle: "short" });
}

export const fmtInt = (n) => (n == null ? "-" : Math.round(Number(n)).toLocaleString("ru-RU"));

// "1,5" / " 3 " -> number, "" -> undefined, anything else -> NaN
export function toNum(s) {
  const t = String(s ?? "").trim().replace(",", ".");
  if (t === "") return undefined;
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : NaN;
}

const RU_NOUNS = {
  village: ["деревня", "деревни", "деревень"],
  player: ["игрок", "игрока", "игроков"],
  "NPC-игрок": ["NPC-игрок", "NPC-игрока", "NPC-игроков"],
  "NPC player": ["NPC-игрок", "NPC-игрока", "NPC-игроков"],
  account: ["учётная запись", "учётные записи", "учётных записей"],
  tribe: ["племя", "племени", "племён"],
  member: ["участник", "участника", "участников"],
  report: ["отчёт", "отчёта", "отчётов"],
  dialog: ["диалог", "диалога", "диалогов"],
  "диалог": ["диалог", "диалога", "диалогов"],
  warning: ["предупреждение", "предупреждения", "предупреждений"],
  "предупреждение": ["предупреждение", "предупреждения", "предупреждений"],
  entry: ["запись", "записи", "записей"],
};
export const plural = (n, one, many) => {
  const forms = RU_NOUNS[one];
  if (forms) {
    const form = new Intl.PluralRules("ru").select(Number(n));
    const index = form === "one" ? 0 : form === "few" ? 1 : 2;
    return `${fmtInt(n)} ${forms[index]}`;
  }
  return `${fmtInt(n)} ${n === 1 ? one : many ?? one + "s"}`;
};
