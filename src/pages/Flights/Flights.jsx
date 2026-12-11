import "./Flights.css";
import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, useSearchParams } from "react-router-dom";
import ServiceMenu from "../../components/ServiceMenu/ServiceMenu";
import SearchLoader from "../../components/SearchLoader/SearchLoader";
import PageLoader from "../../components/PageLoader/PageLoader";
import { findSegment, segmentFare, getFullFare, runsOnDate, weekdayName } from "../../utils/trainSegment";
const API_URL = import.meta.env.VITE_API_URL;
const Flights = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const [from, setFrom] = useState(searchParams.get("from") || "");
    const [to, setTo] = useState(searchParams.get("to") || "");
    const [date, setDate] = useState(searchParams.get("date") || "");
    const [flights, setFlights] = useState([]);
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
    const fetchFlights = async (fromValue, toValue, instant = false, dateValue = "") => {
        setApplied({ from: fromValue, to: toValue, date: dateValue });
        const startTime = Date.now();
        try {
            setLoading(true);
            setError("");
            setFlights([]);
            const response = await axios.get(`${API_URL}/api/flights`, {
                params: {
                    from: fromValue,
                    to: toValue
                }
            });
            if (!instant) {
                const elapsedTime = Date.now() - startTime;
                const remainingTime = Math.max(2500 - elapsedTime, 0);
                await new Promise((resolve) =>
                    setTimeout(resolve, remainingTime)
                );
            }
            setFlights(response.data.flights || []);
            setSearched(true);
        } catch (err) {
            console.error(err);
            setError(
                err.response?.data?.message ||
                "Unable to search flights"
            );
        } finally {
            setLoading(false);
        }
    };
    const searchFlights = (e) => {
        e.preventDefault();
        if (!from || !to) {
            setError("Please enter departure and destination");
            return;
        }
        const next = { from, to };
        if (date) next.date = date;
        setSearchParams(next, { replace: true });
        fetchFlights(from, to, false, date);
    };
    useEffect(() => {
        const savedFrom = searchParams.get("from");
        const savedTo = searchParams.get("to");
        if (savedFrom && savedTo) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            fetchFlights(savedFrom, savedTo, true, searchParams.get("date") || "");
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const visible = flights
        .map((f) => ({ flight: f, seg: findSegment(f, applied.from, applied.to) }))
        .filter(({ flight, seg }) => runsOnDate(flight, applied.date, seg));
    const detailQuery = (() => {
        const q = new URLSearchParams();
        if (applied.from) q.set("from", applied.from);
        if (applied.to) q.set("to", applied.to);
        if (applied.date) q.set("date", applied.date);
        const str = q.toString();
        return str ? `?${str}` : "";
    })();
    return (
        <div className="flights-page">
            { }
            {loading && (
                <PageLoader type="flight" />
            )}
            { }
            <section className="flight-hero">
                <div className="flight-overlay"></div>
                <div className="flight-content">
                    <p className="flight-tag">
                        FLY WITH EASE
                    </p>
                    <h1>
                        Find Your Perfect
                        <span> Flight</span>
                    </h1>
                    <p>
                        Search flights, compare options and
                        plan your next journey.
                    </p>
                    { }
                    <ServiceMenu />
                    <form
                        className="flight-search"
                        onSubmit={searchFlights}
                    >
                        { }
                        <div className="flight-input">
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
                            className="flight-swap"
                            onClick={() => {
                                setFrom(to);
                                setTo(from);
                            }}
                        >
                            ⇄
                        </button>
                        { }
                        <div className="flight-input">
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
                        <div className="flight-input">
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
                            className="flight-search-btn"
                            disabled={loading}
                        >
                            {loading
                                ? "Searching..."
                                : "Search Flights →"}
                        </button>
                    </form>
                </div>
            </section>
            { }
            <section className="flight-results">
                { }
                {error && (
                    <div className="flight-error">
                        {error}
                    </div>
                )}
                { }
                {loading && (
                    <SearchLoader type="flight" />
                )}
                { }
                {!loading &&
                    flights.length === 0 &&
                    !error && (
                        <div className="empty-flights">
                            <div>
                                ✈️
                            </div>
                            <h2>
                                {searched ? "No flights found" : "Search for a flight"}
                            </h2>
                            <p>
                                {searched
                                    ? "No flights available for this route. Check the city or airport and try again."
                                    : "Enter your departure and destination to find available flights."}
                            </p>
                        </div>
                    )
                }
                { }
                {loading && (
                    <div className="flight-loading">
                        Searching for flights...
                    </div>
                )}
                { }
                {!loading && searched && !error && flights.length > 0 && (
                    <div className="flight-summary">
                        {visible.length} flight{visible.length === 1 ? "" : "s"} found
                        {applied.date ? ` for ${weekdayName(applied.date)}, ${applied.date}` : ""}
                    </div>
                )}
                {!loading && searched && !error && flights.length > 0 && visible.length === 0 && (
                    <div className="empty-flights">
                        <div>📅</div>
                        <h2>No flights on this date</h2>
                        <p>
                            None of the flights from {applied.from} to {applied.to} operate on{" "}
                            {weekdayName(applied.date)}. Try a different date.
                        </p>
                    </div>
                )}
                {!loading &&
                    visible.map(({ flight, seg }) => {
                        const baseFare = getFullFare(flight.classes?.Economy);
                        const economyFare = seg ? segmentFare(baseFare, flight, seg) : baseFare;
                        return (
                            <div
                                className="flight-card"
                                key={flight.flightNo}
                            >
                                { }
                                <div className="flight-airline">
                                    <div className="airline-logo">
                                        ✈️
                                    </div>
                                    <div>
                                        <h3>
                                            {flight.airline}
                                        </h3>
                                        <span>
                                            {flight.flightNo}
                                        </span>
                                    </div>
                                </div>
                                { }
                                <div className="flight-route">
                                    <div>
                                        <strong>
                                            {seg ? seg.departure : flight.departure}
                                        </strong>
                                        <span>
                                            {flight.sourceCode}
                                        </span>
                                    </div>
                                    { }
                                    <div className="flight-duration">
                                        <span>
                                            {seg ? seg.duration || flight.duration : flight.duration}
                                        </span>
                                        <div className="route-line">
                                            ─────────✈
                                        </div>
                                        <small>
                                            Direct
                                        </small>
                                    </div>
                                    <div>
                                        <strong>
                                            {seg ? seg.arrival : flight.arrival}
                                        </strong>
                                        <span>
                                            {flight.destinationCode}
                                        </span>
                                    </div>
                                </div>
                                { }
                                <div className="flight-price">
                                    <span>
                                        Starting from
                                    </span>
                                    <strong>
                                        {economyFare ? `₹${economyFare}` : "N/A"}
                                    </strong>
                                    { }
                                    <button
                                        onClick={() =>
                                            navigate(
                                                `/single/flight/${flight.flightNo}${detailQuery}`
                                            )
                                        }
                                    >
                                        View Flight →
                                    </button>
                                </div>
                            </div>
                        );
                    })}
            </section>
        </div>
    );
};
export default Flights;