import { Card, Chip, Switch } from "./kit.jsx";

const defaultOf = (s) => s.defaultValue ?? s.default;

const OPTION_LABELS = {
  morale: { off: "Отключена", points: "Очки", time: "Время" },
  npcDifficulty: { off: "Отключены", passive: "Пассивный", normal: "Обычный", hard: "Сложный", brutal: "Беспощадный" },
  npcConquest: { auto: "По уровню сложности", never: "Запрещён", "not-last": "Кроме последней деревни", anything: "Любые деревни" },
  npcAchievements: { off: "Отключены", levels: "Уровни достижений", full: "Полные достижения" },
  supportTargets: { any: "Любые деревни", tribe: "Своё племя" },
  researchSystem: { off: "Без исследований", simple: "Упрощённая", advanced: "Расширенная" },
  noblemanSystem: { off: "Отключена", coins: "Золотые монеты", packages: "Пакеты ресурсов" },
  bonusVillages: { off: "Отключены", normal: "Обычные", better: "Улучшенные" },
};

const optionLabel = (setting, option) =>
  OPTION_LABELS[setting.key]?.[String(option)] ?? String(option);

// values are kept as strings (the backend reports "effective values ... as strings")
export function initialValues(catalog, world) {
  const out = {};
  for (const s of catalog?.settings ?? []) {
    const v = world?.settings?.[s.key] ?? defaultOf(s);
    out[s.key] = v == null ? "" : String(v);
  }
  return out;
}

function Control({ s, value, onChange, id }) {
  if (s.type === "boolean") {
    return <Switch id={id} checked={String(value) === "true"} onChange={(on) => onChange(on ? "true" : "false")} label={String(value) === "true" ? "Вкл." : "Выкл."} />;
  }
  if (s.type === "select") {
    return (
      <select id={id} className="inp" value={value} onChange={(e) => onChange(e.target.value)}>
        {(s.options ?? []).map((o) => (
          <option key={optionLabel(s, o)} value={String(o)}>
            {optionLabel(s, o)}
          </option>
        ))}
      </select>
    );
  }
  return <input id={id} className="inp" type="text" inputMode={s.type === "number" ? "decimal" : undefined} value={value} onChange={(e) => onChange(e.target.value)} />;
}

// one card per settings group, one labelled row per setting
export function SettingsGroups({ catalog, values, onChange }) {
  const groups = [];
  for (const s of catalog?.settings ?? []) {
    let g = groups.find((x) => x.name === s.group);
    if (!g) groups.push((g = { name: s.group, items: [] }));
    g.items.push(s);
  }
  return groups.map((g) => (
    <Card key={g.name} title={g.name} className="settings" flush>
      {g.items.map((s) => {
        const id = "setting_" + s.key;
        const range = s.type === "number" && (s.min != null || s.max != null) ? `${s.min ?? ""}–${s.max ?? ""}` : "";
        return (
          <div className="setrow" key={s.key}>
            <div className="setrow-l">
              <label htmlFor={id}>
                {s.label}
                {s.implemented === false ? <Chip tone="muted" title="Сохранено, но игра пока не использует этот параметр">пока не действует</Chip> : null}
              </label>
              {s.help ? <p>{s.help}</p> : null}
            </div>
            <div className="setrow-c">
              <Control s={s} id={id} value={values[s.key] ?? ""} onChange={(v) => onChange(s.key, v)} />
              {range ? <span className="hint">{range}</span> : null}
            </div>
          </div>
        );
      })}
    </Card>
  ));
}
