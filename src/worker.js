import catalog from "./catalog.json" with {type: "json"};
import page from "./index.html";
import css from "./style.css";
import script from "./app.txt";

const projects = {zetros: "ZETROS_DB", arocs: "AROCS_DB"};
const assets = new Map([
  ["/", [page, "text/html; charset=utf-8"]],
  ["/style.css", [css, "text/css; charset=utf-8"]],
  ["/app.js", [script, "text/javascript; charset=utf-8"]],
]);
const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy": "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'",
};
const close = "Marcó como solucionado";
const reopen = "Reabrió el punto";

function json(data, status = 200) {
  return Response.json(data, {status, headers});
}

function reviewKey(data, vin, item) {
  return data.vehicles.includes(vin) && data.items.some(({id}) => id === item) ? `${vin}:${item}` : null;
}

// Every database statement in this Worker is a SELECT.
async function report(db, data) {
  const [states, activity] = await db.batch([
    db.prepare("SELECT item, owner, solved FROM states"),
    db.prepare(`
      SELECT grouped.*, recent.body AS comment, recent.author AS comment_author,
        recent.time AS comment_time, reopened.author AS reopen_author, reopened.time AS reopen_time
      FROM (
        SELECT item, MAX(time) AS updated,
          SUM(kind = 'comment') AS comments, SUM(kind = 'photo') AS photos,
          SUM(kind = 'change' AND body = ?) AS reopen_count,
          MAX(CASE WHEN kind = 'comment' THEN id END) AS recent_comment,
          MAX(CASE WHEN kind = 'change' AND body = ? THEN id END) AS recent_reopen
        FROM activity
        GROUP BY item
      ) grouped
      LEFT JOIN activity recent ON recent.id = grouped.recent_comment
      LEFT JOIN activity reopened ON reopened.id = grouped.recent_reopen
    `).bind(reopen, reopen),
  ]);
  const active = new Set(data.vehicles.flatMap(vin => data.items.map(({id}) => `${vin}:${id}`)));
  const collect = result => Object.fromEntries(result.results.filter(row => active.has(row.item)).map(row => [row.item, row]));
  return {states: collect(states), activity: collect(activity)};
}

async function detail(db, key) {
  const {results} = await db.prepare(
    "SELECT id, author, time, kind, body FROM activity WHERE item = ? ORDER BY id DESC",
  ).bind(key).all();
  return results.map(row => ({
    ...row,
    statusEvent: row.kind === "change" && (row.body === close || row.body === reopen),
  }));
}

function decode(value) {
  return Uint8Array.from(atob(value.replaceAll("-", "+").replaceAll("_", "/")), char => char.charCodeAt(0));
}

export default {
  async fetch(request, env) {
    try {
      if (request.method !== "GET") return json({error: "Este informe es de solo lectura."}, 405);

      const {pathname, searchParams} = new URL(request.url);
      if (assets.has(pathname)) {
        const [body, type] = assets.get(pathname);
        return new Response(body, {headers: {...headers, "Content-Type": type}});
      }
      if (pathname === "/api/informe") {
        const result = await Promise.all(Object.entries(projects).map(async ([id, binding]) => {
          try {
            return [id, {...catalog[id], ...await report(env[binding], catalog[id])}];
          } catch {
            return [id, {name: catalog[id].name, error: "No se pudo consultar esta base."}];
          }
        }));
        return json(Object.fromEntries(result));
      }
      const match = /^\/api\/(zetros|arocs)\/(historial|foto)$/.exec(pathname);
      if (match) {
        const [, project, action] = match;
        const key = reviewKey(catalog[project], searchParams.get("vin"), searchParams.get("item"));
        if (!key) return json({error: "Revisión inválida."}, 400);
        const db = env[projects[project]];
        if (action === "historial") return json(await detail(db, key));
        const id = Number(searchParams.get("id"));
        if (!Number.isSafeInteger(id) || id < 1) return json({error: "Foto inválida."}, 400);
        const row = await db.prepare("SELECT mime, photo FROM activity WHERE item = ? AND id = ? AND kind = 'photo'")
          .bind(key, id).first();
        if (row?.photo && row.mime === "image/jpeg") {
          return new Response(decode(row.photo), {headers: {...headers, "Content-Type": "image/jpeg"}});
        }
      }
      return json({error: "No encontrado."}, 404);
    } catch {
      return json({error: "No se pudo cargar el informe."}, 502);
    }
  },
};
