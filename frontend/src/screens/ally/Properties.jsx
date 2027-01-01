/* templates ally/props.php: name/tag/homepage/chat channel, recruitment, description, disband and the coat-of-arms box. */
import { useRef, useState } from "react";
import { api } from "../../api";
import { BB, BBToolbar } from "../../lib/bbcode";
import { TribeLogoImage } from "./TribeLogoImage";

export function Properties({ state, run, go }) {
  const { tribe, me } = state;
  const isFounder = me.permissions.includes("found");
  const [name, setName] = useState(tribe.name);
  const [tag, setTag] = useState(tribe.tag);
  const [homepage, setHomepage] = useState(tribe.homepage);
  const [irc, setIrc] = useState(tribe.irc);
  const [apply, setApply] = useState(tribe.allowApply);
  const [template, setTemplate] = useState(tribe.applyTemplate);
  const [desc, setDesc] = useState(tribe.description);
  const [editing, setEditing] = useState(false);
  const [preview, setPreview] = useState(null);
  const area = useRef(null);
  const logoInput = useRef(null);
  const [logoBusy, setLogoBusy] = useState(false);
  const [logoStatus, setLogoStatus] = useState("");

  const uploadLogo = async (e) => {
    e.preventDefault();
    const file = logoInput.current?.files?.[0];
    if (!file || !isFounder || logoBusy) return;
    if (file.size > 256 * 1024) {
      setLogoStatus("Размер герба не должен превышать 256 КиБ.");
      return;
    }
    setLogoBusy(true);
    setLogoStatus("");
    try {
      if (await run(() => api.uploadTribeLogo(file))) {
        if (logoInput.current) logoInput.current.value = "";
        setLogoStatus("Герб сохранён.");
      }
    } finally { setLogoBusy(false); }
  };
  const removeLogo = async () => {
    if (!isFounder || logoBusy || !window.confirm("Удалить текущий герб племени?")) return;
    setLogoBusy(true);
    setLogoStatus("");
    try {
      if (await run(() => api.removeTribeLogo())) setLogoStatus("Герб удалён.");
    } finally { setLogoBusy(false); }
  };

  const saveDesc = (e) => {
    e.preventDefault();
    if (e.nativeEvent.submitter?.name === "preview") return setPreview(desc);
    setPreview(null);
    run(() => api.tribeDescription(desc)).then((ok) => ok && setEditing(false));
  };
  const disband = (e) => {
    e.preventDefault();
    if (window.confirm("Вы действительно хотите распустить племя?")) run(() => api.tribeDisband());
  };

  return (
    <div id="ally_content">
      <table cellSpacing="0">
        <tbody>
          <tr>
            <td valign="top">
              <form method="post" onSubmit={(e) => { e.preventDefault(); run(() => api.tribeProperties({ name, tag, homepage, irc })); }}>
                <table width="100%" className="vis">
                  <tbody>
                    <tr>
                      <th colSpan="2">Настройки племени</th>
                    </tr>
                    <tr>
                      <td>Название племени</td>
                      <td><input type="text" value={name} name="name" onChange={(e) => setName(e.target.value)} /></td>
                    </tr>
                    <tr>
                      <td width="140">Тег (не более 6 символов):</td>
                      <td><input type="text" value={tag} maxLength="6" name="tag" onChange={(e) => setTag(e.target.value)} /></td>
                    </tr>
                    <tr>
                      <td width="140">Сайт:</td>
                      <td><input type="text" value={homepage} size="50" maxLength="128" name="homepage" onChange={(e) => setHomepage(e.target.value)} /></td>
                    </tr>
                    <tr>
                      <td width="140">IRC-канал:</td>
                      <td><input type="text" value={irc} size="50" maxLength="128" name="irc-channel" onChange={(e) => setIrc(e.target.value)} /></td>
                    </tr>
                    <tr>
                      <td colSpan="2"><input className="btn" type="submit" value="Сохранить" /></td>
                    </tr>
                  </tbody>
                </table>
              </form>
              <form method="post" onSubmit={(e) => { e.preventDefault(); run(() => api.tribeRecruitment(apply, template)); }}>
                <table width="100%" className="vis">
                  <tbody>
                    <tr>
                      <th colSpan="2">Набор в племя</th>
                    </tr>
                    <tr>
                      <td width="140">Приём заявок</td>
                      <td>
                        <input type="checkbox" checked={apply} id="applications_enabled" name="applications_enabled" onChange={(e) => setApply(e.target.checked)} />{" "}
                        <label htmlFor="applications_enabled">Игроки могут подавать заявки</label>
                      </td>
                    </tr>
                    <tr>
                      <td width="140" valign="top">Шаблон заявки:</td>
                      <td><textarea name="application_template" cols="40" rows="5" value={template} onChange={(e) => setTemplate(e.target.value)} /></td>
                    </tr>
                    <tr>
                      <td colSpan="2"><input className="btn" type="submit" value="Сохранить" /></td>
                    </tr>
                  </tbody>
                </table>
              </form>
              {isFounder && (
                <table width="100%" className="vis">
                  <tbody>
                    <tr>
                      <th>Роспуск племени</th>
                    </tr>
                    <tr>
                      <td>
                        <a className="evt-confirm btn" href="#" onClick={disband}>Распустить племя</a>
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}
            </td>
            <td width="360" valign="top">
              <form name="edit_profile" method="post" onSubmit={saveDesc}>
                <table width="100%" className="vis">
                  <tbody style={{ display: editing ? undefined : "none" }} id="tribe_announcement_edit">
                    <tr>
                      <th width="100%" colSpan="2">Description</th>
                    </tr>
                    <tr align="center" id="bb_row">
                      <td colSpan="2"><BBToolbar area={area} onChange={setDesc} /></td>
                    </tr>
                    <tr id="edit_row">
                      <td colSpan="2">
                        <textarea rows="15" style={{ width: "100%", height: 150 }} name="desc_text" id="desc_text" className="ie8scrollfix"
                          ref={area} value={desc} onChange={(e) => setDesc(e.target.value)} />
                      </td>
                    </tr>
                    <tr id="submit_row">
                      <td>
                        <input type="submit" value="Сохранить" name="edit" /> <input type="submit" value="Предпросмотр" name="preview" />
                      </td>
                      <td align="right"><a target="_blank" rel="noreferrer" href="http://help.die-staemme.de/wiki/BB-Codes">BB-коды</a></td>
                    </tr>
                  </tbody>
                  <tbody id="tribe_announcement_show" style={{ display: editing && preview === null ? "none" : undefined }}>
                    <tr>
                      <th width="100%" colSpan="2">Description</th>
                    </tr>
                    <tr align="center" id="show_row">
                      <td><BB text={preview ?? tribe.description} go={go} /></td>
                    </tr>
                  </tbody>
                </table>
              </form>{" "}
              {!editing && (
                <a className="btn" href="#" id="tribe_announcement_edit_link" onClick={(e) => { e.preventDefault(); setDesc(tribe.description); setEditing(true); }}>изменить</a>
              )}
              <br />
              <br />
              <form method="post" encType="multipart/form-data" onSubmit={uploadLogo}>
                <table className="vis">
                  <tbody>
                    <tr>
                      <th>Герб племени:</th>
                    </tr>
                    <tr>
                      <td>
                        {tribe.logoRevision && <TribeLogoImage id={tribe.id} revision={tribe.logoRevision} name={tribe.name} />}
                        {isFounder && (
                          <>
                            <input ref={logoInput} name="image" type="file" size="40" aria-label="Выбрать герб племени" required accept="image/png,image/jpeg,image/gif" disabled={logoBusy} />
                            <br />
                            <span className="small">макс. 300×200, 256 КиБ (jpg, jpeg, png, gif). Для GIF используется первый кадр.</span>
                            <br />
                            <input type="submit" className="btn" value="OK" disabled={logoBusy} />
                            {tribe.logoRevision && <button type="button" className="btn" disabled={logoBusy} onClick={removeLogo}>Удалить герб</button>}
                            <div role="status">{logoStatus}</div>
                          </>
                        )}
                        {!isFounder && !tribe.logoRevision && <small>Герб не загружен.</small>}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </form>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
