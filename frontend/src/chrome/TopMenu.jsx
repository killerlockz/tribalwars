import { OV, PLAYER_NAME } from "../lib/data";
import { hashOf } from "../lib/nav";

export const MENU = [
  {
    label: "Обзоры",
    screen: OV("combined"),
    children: [
      ["Общий обзор", OV("combined")],
      ["Производство", OV("prod")],
      ["Транспорт", OV("trader")],
      ["Войска", OV("units")],
      ["Команды", OV("commands")],
      ["Входящие", OV("incomings")],
      ["Здания", OV("buildings")],
      ["Исследования", OV("tech")],
      ["Группы", OV("groups")],
    ],
  },
  { label: "Карта", screen: "map", id: "menu_map_link" },
  {
    label: "Отчёты",
    screen: "report:all",
    reports: true,
    children: [
      ["Все отчёты", "report:all"],
      ["Атаки", "report:attack"],
      ["Оборона", "report:defense"],
      ["Поддержка", "report:support"],
      ["Торговля", "report:trade"],
      ["Разное", "report:other"],
      ["Пересланные", "report:forwarded"],
      ["Фильтр", "report:filter"],
      ["Заблокировать отправителя", "settings:block"],
      ["Публичные отчёты", "report:public"],
    ],
  },
  {
    label: "Почта",
    mail: true,
    screen: "mail:in",
    children: [
      ["Почта", "mail:in"],
      ["Рассылка", "mail:mass_out"],
      ["Написать сообщение", "mail:new"],
      ["Заблокировать отправителя", "settings:block"],
      ["Адресная книга", "mail:address"],
      ["Папки", "mail:groups"],
    ],
  },
  { pad: "lpad" },
  {
    ranking: true,
    label: "Рейтинг",
    screen: "ranking:player",
    children: [
      ["Племена", "ranking:ally"],
      ["Игроки", "ranking:player"],
      ["Племена континента", "ranking:con_ally"],
      ["Игроки континента", "ranking:con_player"],
      ["Рейтинг побеждённых противников (племена)", "ranking:kill_ally"],
      ["Побеждённые противники", "ranking:kill_player"],
      ["Войны", "ranking:wars"],
    ],
  },
  {
    label: "Племя",
    screen: "ally",
    ally: true,
    // layouts/game.php: with an unread forum post the entry gets the "new_post" icon and this dropdown
    children: [
      ["Обзор", "ally:overview"],
      ["Профиль", "ally:profile"],
      ["Участники", "ally:members"],
      ["Форум племени", "ally:forum"],
    ],
  },
  { pad: "rpad" },
  {
    label: "Профиль",
    screen: "info_player",
    profile: true,
    children: [
      ["__player__", "info_player", "badge"],
      ["Инвентарь", "Инвентарь", "badge badge-inventory"],
      ["Ежедневный бонус", "inventory:daily", "badge"],
      ["Достижения", "info_player:awards", "badge"],
      ["Статистика", "info_player:stats_own", "badge"],
      ["Друзья", "buddies", "badge badge-buddy"],
      ["Заблокированные игроки", "info_player:block", "badge"],
    ],
  },
  {
    label: "Настройки",
    screen: "settings",
    children: [
      ["Профиль", "settings:profile"],
      ["Настройки", "settings:settings"],
      ["Сменить пароль", "settings:change_passwd"],
      ["Режим отпуска", "settings:vacation"],
      ["Удалить аккаунт", "settings:delete"],
      ["Уведомления", "settings:notify"],
      ["Настроить панель быстрого доступа", "settings:quickbar"],
      ["Входы", "settings:logins"],
      ["Опросы", "settings:poll"],
      ["Панель инструментов", "settings:toolbar"],
      ["iPhone и Android", "settings:push"],
      ["Заблокировать игрока", "settings:block"],
      ["Обращение в поддержку", "settings:ticket"],
    ],
  },
];

export function DropDown({ items, go, playerName, counts = {} }) {
  return (
    <table cellSpacing="0" className="menu_column">
      <tbody>
        {items.map(([label, target, badge]) => (
          <tr key={label + target}>
            <td className="menu-column-item">
              <a href={hashOf(target)} onClick={(e) => go(e, target)}>
                {label === "__player__" ? playerName : label}
                {badge && <span className={badge}>{counts[target] > 0 ? ` (${counts[target]})` : " "}</span>}
              </a>
            </td>
          </tr>
        ))}
        <tr>
          <td className="bottom">
            <div className="corner" />
            <div className="decoration" />
          </td>
        </tr>
      </tbody>
    </table>
  );
}

export function TopMenu({ go, unreadReports = 0, newForumPost = false, newMails = 0, friendRequests = 0, newItems = 0, dailyBonus = 0, points, playerName = PLAYER_NAME, rank = 1 }) {
  return (
    <div id="topContainer">
      <table id="topTable" style={{ textAlign: "center" }} cellSpacing="0">
        <tbody>
          <tr>
            <td style={{ textAlign: "center" }}>
              <table className="menu nowrap" style={{ whiteSpace: "nowrap" }}>
                <tbody>
                  <tr id="menu_row">
                    <td className="menu-side" />
                    {MENU.map((item, i) => {
                      if (item.pad) return <td key={i} className={"menu-item " + item.pad} />;
                      if (item.ally && newForumPost) {
                        return (
                          <td key={i} className="menu-item">
                            <a href={hashOf(item.screen)} onClick={(e) => go(e, item.screen)}>
                              &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;{item.label}
                            </a>
                            <div className="buttonicon">
                              <a href={hashOf("ally:forum")} onClick={(e) => go(e, "ally:forum")} style={{ display: "inline" }}>
                                <span className="icon header new_post" title="Новые сообщения на форуме племени" />
                              </a>
                            </div>
                            <DropDown items={item.children} go={go} playerName={playerName} counts={{ buddies: friendRequests, inventory: newItems, "inventory:daily": dailyBonus }} />
                          </td>
                        );
                      }
                      const dropdown = !item.ally && item.children && (
                        <DropDown items={item.children} go={go} playerName={playerName} counts={{ buddies: friendRequests, inventory: newItems, "inventory:daily": dailyBonus }} />
                      );
                      if (item.ranking) {
                        return (
                          <td key={i} className="menu-item" id="topdisplay">
                            <div className="bg">
                              <a href={hashOf(item.screen)} onClick={(e) => go(e, item.screen)}>{item.label}</a>
                              <div className="rank">
                                (<span id="rank_rank">{rank}</span>.|<span id="rank_points">{points}</span> P)
                              </div>
                              {dropdown}
                            </div>
                          </td>
                        );
                      }
                      return (
                        <td key={i} className="menu-item">
                          <a id={item.id} href={hashOf(item.screen)} onClick={(e) => go(e, item.screen)}>
                            {item.reports && (
                              <span id="new_report" className={"icon header new_report" + (unreadReports > 0 ? "" : "_faded")} />
                            )}
                            {item.mail && newMails > 0 && <span className="icon header new_mail" title="Новое письмо" />}
                            {item.profile ? <> {item.label} <span id="menu_counter_profile" className="badge">{friendRequests + newItems + dailyBonus > 0 ? `(${friendRequests + newItems + dailyBonus})` : ""}</span></> : item.label}
                            {item.reports && (
                              <>
                                {" "}
                                <span id="menu_report_count" className="badge badge-report">
                                  {unreadReports > 0 ? `(${unreadReports})` : ""}
                                </span>
                              </>
                            )}
                          </a>
                          {dropdown}
                        </td>
                      );
                    })}
                    <td className="menu-side">
                      <img src="/graphic/loading.gif" id="loading_content" style={{ display: "none" }} alt="" />
                    </td>
                  </tr>
                </tbody>
              </table>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
