import "./Trains.css";
import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, useSearchParams } from "react-router-dom";
import ServiceMenu from "../../components/ServiceMenu/ServiceMenu";
import PageLoader from "../../components/PageLoader/PageLoader";
import {
    findSegment,
    segmentFare,
    getFullFare,
    runsOnDate,
    weekdayName,
    normalizeStops,
} from "../../utils/trainSegment";
const API_URL = import.meta.env.VITE_API_URL;
const Trains = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const [from, setFrom] = useState(searchParams.get("from") || "");
    const [to, setTo] = useState(searchParams.get("to") || "");
    const [date, setDate] = useState(searchParams.get("date") || "");
    const [trains, setTrains] = useState([]);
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
    const fetchTrains = async (fromValue, toValue, instant = false, dateValue = "") => {
        setApplied({ from: fromValue, to: toValue, date: dateValue });
        const startTime = Date.now();
        try {
            setLoading(true);
            setError("");
            setTrains([]);
            const response = await axios.get(`${API_URL}/api/trains`, {
                params: {
                    from: fromValue,
                    to: toValue
                }
            });
            if (!instant) {
                const elapsedTime = Date.now() - startTime;
                const remainingTime = Math.max(2000 - elapsedTime, 0);
                await new Promise((resolve) =>
                    setTimeout(resolve, remainingTime)
                );
            }
            const list = response.data.trains || [];
            // make sure every train has its stops so we can show the exact leg
            const enriched = await Promise.all(
                list.map(async (t) => {
                    if (normalizeStops(t.stops).length >= 2) return t;
                    try {
                        const r = await axios.get(
                            `${API_URL}/api/trains/${t.trainNo}`,
                            { withCredentials: true }
                        );
                        const full = r.data?.train || r.data?.data || r.data;
                        return { ...t, ...full, stops: full?.stops ?? t.stops };
                    } catch {
                        return t;
                    }
                })
            );
            setTrains(enriched.filter((x, i, arr) => arr.findIndex((y) => y.trainNo === x.trainNo) === i));
            setSearched(true);
        } catch (err) {
            console.error(err);
            setError(
                err.response?.data?.message ||
                "Unable to search trains"
            );
        } finally {
            setLoading(false);
        }
    };
    const searchTrains = (e) => {
        e.preventDefault();
        if (!from || !to) {
            setError("Please enter departure and destination");
            return;
        }
        const next = { from, to };
        if (date) next.date = date;
        setSearchParams(next, { replace: true });
        fetchTrains(from, to, false, date);
    };
    useEffect(() => {
        const savedFrom = searchParams.get("from");
        const savedTo = searchParams.get("to");
        if (savedFrom && savedTo) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            fetchTrains(savedFrom, savedTo, true, searchParams.get("date") || "");
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const visible = trains
        .map((t) => {
            const seg = findSegment(t, applied.from, applied.to);
            return { train: t, seg };
        })
        .filter(({ train, seg }) => runsOnDate(train, applied.date, seg));
    const detailQuery = (() => {
        const q = new URLSearchParams();
        if (applied.from) q.set("from", applied.from);
        if (applied.to) q.set("to", applied.to);
        if (applied.date) q.set("date", applied.date);
        const str = q.toString();
        return str ? `?${str}` : "";
    })();

    return (
        <div className="trains-page">
            { }
            <section className="train-hero">
                <div className="train-overlay"></div>
                <div className="train-content">
                    <p className="train-tag">
                        🚆 TRAVEL BY TRAIN
                    </p>
                    <h1>
                        Find Your Perfect
                        <span> Train</span>
                    </h1>
                    <p>
                        Search trains, compare timings and
                        plan your next railway journey.
                    </p>
                    <ServiceMenu />
                    { }
                    <form
                        className="train-search"
                        onSubmit={searchTrains}
                    >
                        { }
                        <div className="train-input">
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
                            className="train-swap"
                            onClick={() => {
                                setFrom(to);
                                setTo(from);
                            }}
                        >
                            ⇄
                        </button>
                        { }
                        <div className="train-input">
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
                        <div className="train-input">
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
                            className="train-search-btn"
                            disabled={loading}
                        >
                            {loading
                                ? "Searching..."
                                : "Search Trains →"}
                        </button>
                    </form>
                </div>
            </section>
            { }
            <section className="train-results">
                { }
                {error && (
                    <div className="train-error">
                        {error}
                    </div>
                )}
                { }
                {loading && (
                    <PageLoader type="train" />
                )}
                { }
                {!loading &&
                    trains.length === 0 &&
                    !error && (
                        <div className="empty-trains">
                            <div>🚆</div>
                            <h2>
                                {searched ? "No trains found" : "Search for a train"}
                            </h2>
                            <p>
                                {searched
                                    ? "No trains available for this route. Check the station names and try again."
                                    : "Enter your departure and destination to find available trains."}
                            </p>
                        </div>
                    )}
                { }
                {!loading && searched && !error && trains.length > 0 && (
                    <div className="train-summary">
                        {visible.length} train{visible.length === 1 ? "" : "s"} found
                        {applied.date
                            ? ` for ${weekdayName(applied.date)}, ${applied.date}`
                            : ""}
                    </div>
                )}
                {!loading && searched && !error && trains.length > 0 && visible.length === 0 && (
                    <div className="empty-trains">
                        <div>📅</div>
                        <h2>No trains run on this date</h2>
                        <p>
                            None of the trains between {applied.from} and {applied.to} run on{" "}
                            {weekdayName(applied.date)}. Try a different date.
                        </p>
                    </div>
                )}
                {!loading &&
                    visible.map(({ train, seg }) => {
                        const classEntries = Object.entries(train.classes || {});
                        return (
                        <div className="train-card" key={train.trainNo}>
                            <div className="train-info">
                                <div className="train-logo">🚆</div>
                                <div>
                                    <h3>{train.trainName}</h3>
                                    <span>Train No: {train.trainNo}</span>
                                </div>
                            </div>
                            <div className="train-route">
                                <div>
                                    <strong>{seg ? seg.departure : train.departure}</strong>
                                    <span>{seg ? seg.fromStop.station : train.source}</span>
                                </div>
                                <div className="train-duration">
                                    <span>{seg ? seg.duration || train.duration : train.duration}</span>
                                    <div className="train-line"></div>
                                    <small>
                                        {seg ? seg.distance : train.distance} km
                                        {seg && seg.stopsBetween > 0
                                            ? ` • ${seg.stopsBetween} stop${seg.stopsBetween === 1 ? "" : "s"}`
                                            : ""}
                                    </small>
                                </div>
                                <div>
                                    <strong>{seg ? seg.arrival : train.arrival}</strong>
                                    <span>{seg ? seg.toStop.station : train.destination}</span>
                                </div>
                            </div>
                            <div className="train-action">
                                <span>{seg ? "Fare for your journey" : "Classes"}</span>
                                <div className="train-fares">
                                    {classEntries.length === 0 && <strong>Available</strong>}
                                    {classEntries.map(([name, data]) => (
                                        <b key={name}>
                                            {name}
                                            <em>
                                                ₹{seg
                                                    ? segmentFare(getFullFare(data), train, seg)
                                                    : getFullFare(data)}
                                            </em>
                                        </b>
                                    ))}
                                </div>
                                <button
                                    onClick={() =>
                                        navigate(`/single/train/${train.trainNo}${detailQuery}`)
                                    }
                                >
                                    View Train →
                                </button>
                            </div>
                        </div>
                        );
                    })}
            </section>
        </div>
    );
};
export default Trains;
