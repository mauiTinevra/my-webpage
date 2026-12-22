// Live class times for the Surya Yoga concept page (/concepts/surya-yoga/schedule.html).
//
// Reads the same public schedule that the studio's Mindbody widget shows and returns
// a small JSON list. It uses no account and no key, and it returns no client data.
// This is not an official Mindbody API: if Mindbody changes the widget, this returns
// an error and the page falls back to a link. The official route is the Mindbody
// Public API, with a key that the studio requests.

const WIDGET =
  'https://go.mindbodyonline.com/book/widgets/schedules/view/e677150bb3f/schedule';
const TIME_ZONE = 'America/Denver';
const DAYS = 28;
const PAGE_SIZE = 40;
const MAX_PAGES = 6;

const dayKey = (date) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(date);

const addDays = (key, n) => {
  const d = new Date(`${key}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** Joins the data chunks that Next.js puts in the page. */
export function readFlight(html) {
  let out = '';
  for (const m of html.matchAll(/self\.__next_f\.push\((\[[\s\S]*?\])\)<\/script>/g)) {
    try {
      const chunk = JSON.parse(m[1]);
      if (typeof chunk[1] === 'string') out += chunk[1];
    } catch {
      // Not a data chunk.
    }
  }
  return out;
}

/** Splits a data stream into rows: `id:json` lines, and `id:T<hex bytes>,text`. */
export function parseRows(stream) {
  const buf = Buffer.from(stream, 'utf8');
  const rows = new Map();
  let i = 0;
  while (i < buf.length) {
    const colon = buf.indexOf(0x3a, i);
    if (colon < 0) break;
    const id = buf.toString('utf8', i, colon).trim();
    if (buf[colon + 1] === 0x54) {
      const comma = buf.indexOf(0x2c, colon);
      const size = parseInt(buf.toString('utf8', colon + 2, comma), 16);
      rows.set(id, buf.toString('utf8', comma + 1, comma + 1 + size));
      i = comma + 1 + size;
    } else {
      let end = buf.indexOf(0x0a, colon);
      if (end < 0) end = buf.length;
      try {
        rows.set(id, JSON.parse(buf.toString('utf8', colon + 1, end)));
      } catch {
        // Module and hint rows are not plain JSON, and are not needed.
      }
      i = end + 1;
    }
  }
  return rows;
}

const follow = (rows, value) => {
  if (typeof value !== 'string') return value;
  const m = value.match(/^\$[@L]?([0-9a-f]+)$/);
  return m && rows.has(m[1]) ? rows.get(m[1]) : value;
};

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…', bull: '•' };

const plainText = (html) =>
  typeof html !== 'string' || html.startsWith('$')
    ? ''
    : html
        .replace(/<br\s*\/?>|<\/(p|div|li)>/gi, '\n')
        .replace(/<[^>]*>/g, '')
        .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
        .replace(/&([a-z]+);/gi, (all, n) => ENTITIES[n.toLowerCase()] ?? all)
        .replace(/[ \t\u00a0]+/g, ' ')
        .replace(/ *\n\s*/g, '\n')
        .trim();

const canBook = (node) =>
  !node.cancelled &&
  node.isBookableOnline &&
  (node.availableOnlineBookings > 0 ? node.bookable : node.waitlistable);

/** The address that the widget's own Book button opens: Mindbody's sign-in, then that class. */
function bookingLink(node, locationId) {
  const item = {
    type: 'class',
    locationId,
    classInstanceId: node.id,
    waitlist: !(node.availableOnlineBookings > 0),
  };
  const url = new URL('/book/cart-launch/136736', WIDGET);
  url.search = new URLSearchParams({
    launch: JSON.stringify({
      item,
      clientAttribution: 'branded-web',
      originPathname: new URL(WIDGET).pathname.replace('/book', ''),
      locale: 'en',
      cartSearchParams: {},
    }),
    context: 'BRANDED',
    widgetType: 'schedules',
    locale: 'en',
  });
  return url.href;
}

/** Finds every class in the rows, whatever the nesting around it is. */
export function collectClasses(rows, types = new Map()) {
  const found = new Map();
  const visit = (node) => {
    if (!node || typeof node !== 'object') return;
    if (typeof node.id === 'string' && node.id.startsWith('cinst_') && node.startDateTime) {
      const staff = follow(rows, follow(rows, node.staff)?.[0]);
      found.set(node.id, {
        id: node.id,
        name: String(node.name).trim(),
        type: types.get(node.sessionTypeId) ?? '',
        about: plainText(follow(rows, node.description)),
        start: new Date(node.startDateTime).toISOString(),
        minutes: node.duration,
        teacher: staff?.displayLabel?.trim() ?? '',
        spots: node.availableOnlineBookings ?? null,
        book: canBook(node) ? bookingLink(node, follow(rows, node.location)?.id) : '',
        cancelled: Boolean(node.cancelled),
        substitute: Boolean(follow(rows, node.classInfo)?.isSubstitute),
      });
      return;
    }
    for (const child of Object.values(node)) visit(child);
  };
  for (const row of rows.values()) visit(row);
  return found;
}

const findKey = (node, key) => {
  if (!node || typeof node !== 'object') return undefined;
  if (key in node) return node[key];
  for (const child of Object.values(node)) {
    const hit = findKey(child, key);
    if (hit !== undefined) return hit;
  }
  return undefined;
};

/** Looks up one of the page's own actions, with the values the page bound to it. */
const readAction = (rows, name) => {
  for (const row of rows.values()) {
    const ref = findKey(row, name);
    if (typeof ref === 'string' && ref.startsWith('$h')) {
      const action = rows.get(ref.slice(2));
      const bound = follow(rows, action?.bound)?.map((v) => follow(rows, v));
      if (action?.id && bound) return { id: action.id, bound };
    }
  }
  return null;
};

async function fetchMore(next, fetchClasses, from, through) {
  const body = new FormData();
  body.append('1', JSON.stringify(next.bound[0]));
  body.append('3', JSON.stringify(fetchClasses.bound[0]));
  body.append('2', '["$@3"]');
  body.append('4', JSON.stringify({ id: fetchClasses.id, bound: '$@2' }));
  body.append(
    '0',
    JSON.stringify([
      '$@1',
      {
        fromDayKey: from,
        count: PAGE_SIZE,
        onlyFirstRange: false,
        throughDayKey: through,
        filters: { locationIds: [], staffIds: [], sessionTypeIds: [], levelNames: [] },
        filterInstanceId: '$undefined',
        fetchClasses: '$h4',
      },
    ]),
  );
  const res = await fetch(WIDGET, {
    method: 'POST',
    headers: { Accept: 'text/x-component', 'Next-Action': next.id },
    body,
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) throw new Error(`schedule page ${from}: ${res.status}`);
  return parseRows(await res.text());
}

export async function readSchedule(now = new Date()) {
  const res = await fetch(WIDGET, { signal: AbortSignal.timeout(9000) });
  if (!res.ok) throw new Error(`schedule: ${res.status}`);
  const rows = parseRows(readFlight(await res.text()));

  const types = new Map();
  const readTypes = (node) => {
    if (!node || typeof node !== 'object') return;
    if (typeof node.id === 'string' && node.id.startsWith('ctype_') && node.name) types.set(node.id, node.name);
    else Object.values(node).forEach(readTypes);
  };
  for (const row of rows.values()) readTypes(row);

  const classes = collectClasses(rows, types);
  if (!classes.size) throw new Error('schedule: no classes found');

  const through = addDays(dayKey(now), DAYS - 1);
  const last = () =>
    [...classes.values()].reduce((max, c) => (c.start > max ? c.start : max), '');

  // `complete` is false when only the first days could be read.
  let complete = false;
  const next = readAction(rows, 'getNextClasses');
  const fetchClasses = readAction(rows, 'fetchClasses');
  if (next && fetchClasses) {
    try {
      let from = addDays(dayKey(new Date(last())), 1);
      for (let page = 0; page < MAX_PAGES && from <= through; page++) {
        const more = collectClasses(await fetchMore(next, fetchClasses, from, through), types);
        if (!more.size) {
          complete = true;
          break;
        }
        for (const [id, c] of more) classes.set(id, c);
        const following = addDays(dayKey(new Date(last())), 1);
        if (following <= from) break;
        from = following;
      }
      if (from > through) complete = true;
    } catch (error) {
      console.error(error);
    }
  }

  const list = [...classes.values()]
    .filter((c) => dayKey(new Date(c.start)) <= through)
    .sort((a, b) => a.start.localeCompare(b.start) || a.name.localeCompare(b.name));
  return { updated: now.toISOString(), timeZone: TIME_ZONE, through, complete, classes: list };
}

export default async function handler(req, res) {
  try {
    const data = await readSchedule();
    // Vercel keeps a copy for five minutes, so visitors don't each load Mindbody.
    res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=300, stale-while-revalidate=3600');
    res.status(200).json(data);
  } catch (error) {
    console.error(error);
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: 'The schedule could not be loaded.' });
  }
}
