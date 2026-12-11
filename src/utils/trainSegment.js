// Helpers for intermediate-station search, date filtering and segment fares.
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const numericValues = (obj) =>
    Object.keys(obj)
        .filter((k) => /^\d+$/.test(k))
        .sort((x, y) => Number(x) - Number(y))
        .map((k) => obj[k]);

// Accepts: [{station..}], {"0":{..},"1":{..}}, [{"0":{..},"1":{..},"_id":".."}], or a JSON string.
export const normalizeStops = (raw) => {
    let stops = raw;
    if (typeof stops === "string") {
        try { stops = JSON.parse(stops); } catch { return []; }
    }
    if (!stops || typeof stops !== "object") return [];
    let list = [];
    if (Array.isArray(stops)) {
        stops.forEach((item) => {
            if (!item || typeof item !== "object") return;
            if (item.station || item.name) list.push(item);
            else list.push(...numericValues(item));   // array wrapping one keyed object
        });
    } else if (stops.station || stops.name) {
        list = [stops];
    } else {
        list = numericValues(stops);
    }
    return list
        .filter((s) => s && typeof s === "object" && (s.station || s.name))
        .map((s) => ({ ...s, station: s.station || s.name }));
};

const clean = (v) =>
    String(v || "").toLowerCase().replace(/\(.*?\)/g, " ").replace(/[^a-z0-9 ]/g, " ").replace(/\s+/g, " ").trim();

const matches = (station, query) => {
    const a = clean(station), b = clean(query);
    if (!a || !b) return false;
    return a === b || a.includes(b) || b.includes(a);
};

const toMin = (t) => {
    const m = /^(\d{1,2}):(\d{2})/.exec(String(t || ""));
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};

const parseDuration = (d) => {
    const m = /(?:(\d+)\s*h)?\s*(?:(\d+)\s*m)?/i.exec(String(d || ""));
    return m && (m[1] || m[2]) ? Number(m[1] || 0) * 60 + Number(m[2] || 0) : null;
};

const fmtDuration = (mins) => {
    if (mins === null || mins < 0 || Number.isNaN(mins)) return "";
    return `${Math.floor(mins / 60)}h ${String(mins % 60).padStart(2, "0")}m`;
};

export const getFullFare = (classData) => {
    if (classData !== null && typeof classData === "object") return Number(classData?.fare) || 0;
    return Number(classData) || 0;
};

// Find the leg of the journey between the entered from/to stations.
export const findSegment = (train, from, to) => {
    if (!train || !from || !to) return null;
    const stops = normalizeStops(train.stops);
    if (stops.length < 2) return null;
    const i = stops.findIndex((s) => matches(s.station, from));
    if (i === -1) return null;
    let j = -1;
    for (let k = i + 1; k < stops.length; k++) {
        if (matches(stops[k].station, to)) { j = k; break; }
    }
    if (j === -1) return null;
    const a = stops[i], b = stops[j];
    const distance = Math.max((Number(b.distance) || 0) - (Number(a.distance) || 0), 0);
    const total = Number(train.distance) || Number(stops[stops.length - 1]?.distance) || 0;
    const isFull = i === 0 && j === stops.length - 1;
    const trainMins = parseDuration(train.duration);

    let departure, arrival, duration;
    if (isFull && train.departure && train.arrival) {
        // whole route: trust the train's own timings
        departure = train.departure;
        arrival = train.arrival;
        duration = train.duration || "";
    } else {
        departure = a.departure || a.arrival || "--";
        arrival = b.arrival || b.departure || "--";
        const dep = toMin(a.departure || a.arrival), arr = toMin(b.arrival || b.departure);
        let mins = null;
        if (dep !== null && arr !== null) {
            mins = ((Number(b.day) || 1) - (Number(a.day) || 1)) * 1440 + arr - dep;
        }
        const plausible = mins !== null && mins > 0 && (!trainMins || mins <= trainMins * 1.2);
        if (plausible) duration = fmtDuration(mins);
        else if (trainMins && total) duration = fmtDuration(Math.round((trainMins * distance) / total));
        else duration = "";
    }
    return {
        fromIndex: i, toIndex: j, fromStop: a, toStop: b,
        departure, arrival, distance, duration,
        isFull,
        stopsBetween: j - i - 1,
    };
};

// Fare for the leg, proportional to distance covered vs the full route.
export const segmentFare = (fullFare, train, seg) => {
    if (!seg || !fullFare) return fullFare;
    const stops = normalizeStops(train.stops);
    const total = Number(train.distance) || Number(stops[stops.length - 1]?.distance) || 0;
    if (!total || !seg.distance) return fullFare;
    return Math.max(Math.round((fullFare * seg.distance) / total), 1);
};

// Does the train run on the chosen travel date from the passenger's boarding station?
export const runsOnDate = (train, dateStr, seg) => {
    if (!dateStr) return true;
    const days = Array.isArray(train.on_which_day) ? train.on_which_day.map((d) => String(d).toLowerCase()) : [];
    if (days.length === 0) return true;
    if (days.some((d) => d.startsWith("daily") || d.startsWith("all"))) return true;
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime())) return true;
    // Boarding on day N of the run means the train left its origin N-1 days earlier.
    d.setDate(d.getDate() - Math.max((Number(seg?.fromStop?.day) || 1) - 1, 0));
    const name = DAY_NAMES[d.getDay()].toLowerCase();
    return days.some((x) => x.startsWith(name));
};

export const weekdayName = (dateStr) => {
    const d = new Date(`${dateStr}T00:00:00`);
    return Number.isNaN(d.getTime()) ? "" : DAY_NAMES[d.getDay()];
};
