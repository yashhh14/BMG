import "./Buses.css";
import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, useSearchParams } from "react-router-dom";
import SearchLoader from "../../components/SearchLoader/SearchLoader";
import ServiceMenu from "../../components/ServiceMenu/ServiceMenu";
import PageLoader from "../../components/PageLoader/PageLoader";
import {
    findSegment, segmentFare, getFullFare, runsOnDate, weekdayName, normalizeStops,
} from "../../utils/trainSegment";
const API_URL = import.meta.env.VITE_API_URL;
const Buses = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const [from, setFrom] = useState(searchParams.get("from") || "");
    const [to, setTo] = useState(searchParams.get("to") || "");
    const [date, setDate] = useState(searchParams.get("date") || "");
    const [buses, setBuses] = useState([]);
    const [applied, setApplied] = useState({
        from: searchParams.get("from") || "",
        to: searchParams.get("to") || "",
        date: searchParams.get("date") || "",
    });
    const [searched, setSearched] = useState(false);
    const [today] = useState(() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const fetchBuses = async (fromValue, toValue, instant = false, dateValue = "") => {
        setApplied({ from: fromValue, to: toValue, date: dateValue });
        const startTime = Date.now();
        try {
            setLoading(true);
            setError("");
            setBuses([]);
            const response = await axios.get(`${API_URL}/api/buses`, {
                params: {
                    from: fromValue,
                    to: toValue
                }
            });
            if (!instant) {
                const elapsedTime = Date.now() - startTime;
                const remainingTime = Math.max(1500 - elapsedTime, 0);
                await new Promise((resolve) =>
                    setTimeout(resolve, remainingTime)
                );
            }
            const list = response.data.buses || [];
            const enriched = await Promise.all(
                list.map(async (b) => {
                    if (normalizeStops(b.stops).length >= 2) return b;
                    try {
                        const r = await axios.get(`${API_URL}/api/buses/${b.busNo}`, { withCredentials: true });
                        const full = r.data?.bus || r.data?.data || r.data;
                        return { ...b, ...full, stops: full?.stops ?? b.stops };
                    } catch {
                        return b;
                    }
                })
            );
            setBuses(enriched.filter((x, i, arr) => arr.findIndex((y) => y.busNo === x.busNo) === i));
            setSearched(true);
        } catch (err) {
            console.error(err);
            setError(
                err.response?.data?.message ||
                "Unable to search buses"
            );
        } finally {
            setLoading(false);
        }
    };
    const searchBuses = (e) => {
        e.preventDefault();
        if (!from || !to) {
            setError("Please enter departure and destination");
            return;
        }
        const next = { from, to };
        if (date) next.date = date;
        setSearchParams(next, { replace: true });
        fetchBuses(from, to, false, date);
    };
    useEffect(() => {
        const savedFrom = searchParams.get("from");
        const savedTo = searchParams.get("to");
        if (savedFrom && savedTo) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            fetchBuses(savedFrom, savedTo, true, searchParams.get("date") || "");
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const visible = buses
        .map((b) => ({ bus: b, seg: findSegment(b, applied.from, applied.to) }))
        .filter(({ bus, seg }) => runsOnDate(bus, applied.date, seg));
    const detailQuery = (() => {
        const q = new URLSearchParams();
        if (applied.from) q.set("from", applied.from);
        if (applied.to) q.set("to", applied.to);
        if (applied.date) q.set("date", applied.date);
        const str = q.toString();
        return str ? `?${str}` : "";
    })();
    return (
        <div className="buses-page">
            { }
            {loading && (
                <PageLoader type="bus" />
            )}
            { }
            <section className="bus-hero">
                <div className="bus-overlay"></div>
                <div className="bus-content">
                    <p className="bus-tag">
                        🚌 TRAVEL BY BUS
                    </p>
                    <h1>
                        Find Your Perfect
                        <span> Bus</span>
                    </h1>
                    <p>
                        Search buses, compare operators and
                        find comfortable journeys.
                    </p>
                    <ServiceMenu />
                    { }
                    <form
                        className="bus-search"
                        onSubmit={searchBuses}
                    >
                        { }
                        <div className="bus-input">
                            <span>📍</span>
                            <div>
                                <input
                                    type="text"
                                    placeholder="From"
                                    value={from}
                                    onChange={(e) =>
                                        setFrom(e.target.value)
                                    }
                                />
                            </div>
                        </div>
                        { }
                        <button
                            type="button"
                            className="bus-swap"
                            onClick={() => {
                                setFrom(to);
                                setTo(from);
                            }}
                        >
                            ⇄
                        </button>
                        { }
                        <div className="bus-input">
                            <span>📍</span>
                            <div>
                                <input
                                    type="text"
                                    placeholder="To"
                                    value={to}
                                    onChange={(e) =>
                                        setTo(e.target.value)
                                    }
                                />
                            </div>
                        </div>
                        { }
                        <div className="bus-input">
                            <span>📅</span>
                            <div>
                                <label>
                                    Date
                                </label>
                                <input
                                    type="date"
                                    min={today}
                                    value={date}
                                    onChange={(e) =>
                                        setDate(e.target.value)
                                    }
                                />
                            </div>
                        </div>
                        { }
                        <button
                            type="submit"
                            className="bus-search-btn"
                            disabled={loading}
                        >
                            {loading
                                ? "Searching..."
                                : "Search Buses →"}
                        </button>
                    </form>
                </div>
            </section>
            { }
            <section className="bus-results">
                { }
                {error && (
                    <div className="bus-error">
                        {error}
                    </div>
                )}
                { }
                {loading && (
                    <SearchLoader type="bus" />
                )}
                { }
                {loading && (
                    <div className="bus-loading">
                        Searching for buses...
                    </div>
                )}
                { }
                {!loading && buses.length === 0 && !error && (
                    <div className="empty-buses">
                        <div>🚌</div>
                        <h2>{searched ? "No buses found" : "Search for a bus"}</h2>
                        <p>
                            {searched
                                ? "No buses available for this route. Check the place names and try again."
                                : "Enter your departure and destination to find available buses."}
                        </p>
                    </div>
                )}
                {!loading && searched && !error && buses.length > 0 && (
                    <div className="bus-summary">
                        {visible.length} bus{visible.length === 1 ? "" : "es"} found
                        {applied.date ? ` for ${weekdayName(applied.date)}, ${applied.date}` : ""}
                    </div>
                )}
                {!loading && searched && !error && buses.length > 0 && visible.length === 0 && (
                    <div className="empty-buses">
                        <div>📅</div>
                        <h2>No buses run on this date</h2>
                        <p>
                            None of the buses between {applied.from} and {applied.to} run on{" "}
                            {weekdayName(applied.date)}. Try a different date.
                        </p>
                    </div>
                )}
                {!loading &&
                    visible.map(({ bus, seg }) => {
                        const fareEntries = Object.entries(bus.fare || {});
                        return (
                            <div className="bus-card" key={bus.busNo}>
                                <div className="bus-info">
                                    <div className="bus-logo">🚌</div>
                                    <div>
                                        <h3>{bus.busName}</h3>
                                        <span>{bus.operator}</span>
                                        <small>{bus.busNo}</small>
                                    </div>
                                </div>
                                <div className="bus-route">
                                    <div>
                                        <strong>{seg ? seg.departure : bus.departure}</strong>
                                        <span>{seg ? seg.fromStop.station : bus.source}</span>
                                    </div>
                                    <div className="bus-duration">
                                        <span>{seg ? seg.duration || bus.duration : bus.duration}</span>
                                        <div className="bus-line"></div>
                                        <small>
                                            {seg ? seg.distance : bus.distance} km
                                            {seg && seg.stopsBetween > 0
                                                ? ` • ${seg.stopsBetween} stop${seg.stopsBetween === 1 ? "" : "s"}`
                                                : ""}
                                        </small>
                                    </div>
                                    <div>
                                        <strong>{seg ? seg.arrival : bus.arrival}</strong>
                                        <span>{seg ? seg.toStop.station : bus.destination}</span>
                                    </div>
                                </div>
                                <div className="bus-price">
                                    <span>{seg ? "Fare for your journey" : "Starting from"}</span>
                                    <div className="bus-fares">
                                        {fareEntries.length === 0 && <strong>N/A</strong>}
                                        {fareEntries.map(([name, data]) => (
                                            <b key={name}>
                                                {name}
                                                <em>₹{seg ? segmentFare(getFullFare(data), bus, seg) : getFullFare(data)}</em>
                                            </b>
                                        ))}
                                    </div>
                                    <small>Seats: {bus.availableSeats}</small>
                                    <button onClick={() => navigate(`/single/bus/${bus.busNo}${detailQuery}`)}>
                                        View Bus →
                                    </button>
                                </div>
                            </div>
                        );
                    })}
            </section>
        </div>
    );
};
export default Buses;