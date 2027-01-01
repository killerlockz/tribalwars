// Условие победы config for a world: none, or one of Господство / Война / Рунные деревни, each with its
// own fully configurable parameters. Used by both "Create world" and a world's Settings page - the caller
// holds the { type, params } value and passes it through unchanged into the world create/update body as
// victoryType / victoryParams (see VictoryService.configure on the backend for the exact keys it parses).
import { Card, Field, Chip } from "./kit.jsx";

const TYPES = [
  ["NONE", "Нет", "Мир будет существовать без ограничения по времени."],
  ["DOMINATION", "Господство", "Одно племя должно удерживать большую часть деревень игроков в течение заданного времени."],
  ["WAR", "Война", "Сильнейшие племена вступают в борьбу до последнего оставшегося."],
  ["RUNE", "Рунные деревни", "Племена соревнуются за контроль над редкими варварскими деревнями высокого уровня."],
];

const DEFAULTS = {
  NONE: {},
  DOMINATION: { thresholdPercent: "65", afterDays: "180", holdDays: "5" },
  WAR: { rosterSize: "10", selectAfterDays: "90", prepDays: "14", bonusResource: "IRON", bonusAmount: "5000" },
  RUNE: { totalTarget: "23", requireEveryPopulatedContinent: "true", holdDays: "7", spawnShare: "0.01" },
};

export function defaultVictoryValue(world) {
  const type = world?.victoryType && DEFAULTS[world.victoryType] ? world.victoryType : "NONE";
  return { type, params: { ...DEFAULTS[type], ...(world?.victoryParams ?? {}) } };
}

export function VictorySettings({ value, onChange }) {
  const { type, params } = value;
  const setType = (t) => onChange({ type: t, params: { ...DEFAULTS[t] } });
  const set = (k) => (e) => onChange({ type, params: { ...params, [k]: e.target.value } });
  const bool = (k) => (e) => onChange({ type, params: { ...params, [k]: String(e.target.checked) } });

  return (
    <Card title="Условие победы" sub="Используются календарные дни: скорость мира не влияет на отсчёт.">
      <div className="choices">
        {TYPES.map(([v, title, text]) => (
          <label key={v} className={"choice" + (type === v ? " on" : "")}>
            <input type="radio" name="victory_type" value={v} checked={type === v} onChange={() => setType(v)} />
            <span>
              <strong>{title}</strong>
              <em>{text}</em>
            </span>
          </label>
        ))}
      </div>

      {type === "DOMINATION" ? (
        <div className="fgrid mt">
          <Field label="Порог (%)" htmlFor="vc_threshold" hint="Доля всех деревень игроков, которую должно удерживать одно племя.">
            <input id="vc_threshold" className="inp" type="number" min="1" max="100" step="0.1" value={params.thresholdPercent} onChange={set("thresholdPercent")} />
          </Field>
          <Field label="Через (дней)" htmlFor="vc_after_days" hint="Возраст мира, после которого условие может сработать.">
            <input id="vc_after_days" className="inp" type="number" min="0" value={params.afterDays} onChange={set("afterDays")} />
          </Field>
          <Field label="Удерживать (дней)" htmlFor="vc_hold_days" hint="Сколько дней подряд необходимо удерживать порог.">
            <input id="vc_hold_days" className="inp" type="number" min="1" value={params.holdDays} onChange={set("holdDays")} />
          </Field>
        </div>
      ) : null}

      {type === "WAR" ? (
        <div className="fgrid mt">
          <Field label="Число племён" htmlFor="vc_roster" hint="Сколько крупнейших племён (по общему количеству очков) участвуют.">
            <input id="vc_roster" className="inp" type="number" min="2" value={params.rosterSize} onChange={set("rosterSize")} />
          </Field>
          <Field label="Выбор через (дней)" htmlFor="vc_select_days" hint="Возраст мира, после которого состав участников фиксируется.">
            <input id="vc_select_days" className="inp" type="number" min="0" value={params.selectAfterDays} onChange={set("selectAfterDays")} />
          </Field>
          <Field label="Подготовка (дней)" htmlFor="vc_prep_days" hint="Время между фиксацией участников и началом войны.">
            <input id="vc_prep_days" className="inp" type="number" min="0" value={params.prepDays} onChange={set("prepDays")} />
          </Field>
          <Field label="Бонусный ресурс" htmlFor="vc_bonus_res" hint="Начисляется в родную деревню каждого выжившего участника победившего племени.">
            <select id="vc_bonus_res" className="inp" value={params.bonusResource} onChange={set("bonusResource")}>
              {[["WOOD", "Дерево"], ["CLAY", "Глина"], ["IRON", "Железо"]].map(([r, label]) => <option key={r} value={r}>{label}</option>)}
            </select>
          </Field>
          <Field label="Размер бонуса" htmlFor="vc_bonus_amt">
            <input id="vc_bonus_amt" className="inp" type="number" min="0" value={params.bonusAmount} onChange={set("bonusAmount")} />
          </Field>
        </div>
      ) : null}

      {type === "RUNE" ? (
        <div className="fgrid mt">
          <Field label="Необходимое число рунных деревень" htmlFor="vc_total" hint="Сколько деревень племя должно удерживать одновременно.">
            <input id="vc_total" className="inp" type="number" min="1" value={params.totalTarget} onChange={set("totalTarget")} />
          </Field>
          <Field label="Удерживать (дней)" htmlFor="vc_rune_hold" hint="Сколько дней подряд необходимо выполнять это условие.">
            <input id="vc_rune_hold" className="inp" type="number" min="1" value={params.holdDays} onChange={set("holdDays")} />
          </Field>
          <Field label="Вероятность появления" htmlFor="vc_spawn" hint="Вероятность того, что новая варварская деревня станет рунной (от 0 до 1).">
            <input id="vc_spawn" className="inp" type="number" min="0" max="1" step="0.001" value={params.spawnShare} onChange={set("spawnShare")} />
          </Field>
          <Field label="На каждом заселённом континенте" htmlFor="vc_continents" hint="На каждом континенте, где есть деревня игрока, должна удерживаться хотя бы одна рунная деревня.">
            <label className="choice inline">
              <input id="vc_continents" type="checkbox" checked={params.requireEveryPopulatedContinent === "true" || params.requireEveryPopulatedContinent === true} onChange={bool("requireEveryPopulatedContinent")} />
              <span>Обязательно</span>
            </label>
          </Field>
        </div>
      ) : null}
    </Card>
  );
}

export function VictoryBadge({ world }) {
  if (!world?.victoryWonTribeName) return null;
  return <Chip tone="ok">Победитель: {world.victoryWonTribeName}</Chip>;
}
