import "./Cabs.css";
import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, useSearchParams } from "react-router-dom";
import ServiceMenu from "../../components/ServiceMenu/ServiceMenu";
import SearchLoader from "../../components/SearchLoader/SearchLoader";
import PageLoader from "../../components/PageLoader/PageLoader";

const API_URL = import.meta.env.VITE_API_URL;
const Cabs = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const [city, setCity] = useState(searchParams.get("city") || "");
    const [date, setDate] = useState(searchParams.get("date") || "");
    const [km, setKm] = useState(searchParams.get("km") || "");
    const [today] = useState(() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    });
    const [searched, setSearched] = useState(false);
    const [cabs, setCabs] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const fetchCabs = async (cityValue, instant = false) => {
        const startTime = Date.now();
        try {
            setLoading(true);
            setError("");
            setCabs([]);
            const response = await axios.get(`${API_URL}/api/cabs`, {
                params: {
                    city: cityValue
                }
            });
            if (!instant) {
                const elapsedTime = Date.now() - startTime;
                const remainingTime = Math.max(1500 - elapsedTime, 0);
                await new Promise((resolve) =>
                    setTimeout(resolve, remainingTime)
                );
            }
            setCabs(response.data.cabs || []);
            setSearched(true);
        } catch (err) {
            console.error(err);
            setError(
                err.response?.data?.message ||
                "Unable to search cabs"
            );
        } finally {
            setLoading(false);
        }
    };
    const searchCabs = (e) => {
        e.preventDefault();
        if (!city) {
            setError("Please enter a city");
            return;
        }
        const next = { city };
        if (date) next.date = date;
        if (km) next.km = km;
        setSearchParams(next, { replace: true });
        fetchCabs(city);
    };
    useEffect(() => {
        const savedCity = searchParams.get("city");
        if (savedCity) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            fetchCabs(savedCity, true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const distance = Number(searchParams.get("km")) || 0;
    const tripFare = (cab) =>
        (Number(cab.baseFare) || 0) + distance * (Number(cab.farePerKm) || 0);
    const detailQuery = (() => {
        const q = new URLSearchParams();
        if (searchParams.get("city")) q.set("city", searchParams.get("city"));
        if (searchParams.get("date")) q.set("date", searchParams.get("date"));
        if (distance) q.set("km", String(distance));
        const str = q.toString();
        return str ? `?${str}` : "";
    })();
    return (
        <div className="cabs-page">
            {loading && <PageLoader type="cab" />}
            <section className="cab-hero">
                <div className="cab-overlay"></div>
                <div className="cab-content">
                    <p className="cab-tag">🚕 BOOK A CAB</p>
                    <h1>
                        Your Ride,
                        <span> Your Way</span>
                    </h1>
                    <p>
                        Find reliable cabs and comfortable rides
                        wherever you go.
                    </p>
                    <ServiceMenu />

                    <form className="cab-search" onSubmit={searchCabs}>
                        <div className="cab-input">
                            <span>📍</span>

                            <div>
                                <input
                                    type="text"
                                    placeholder="City"
                                    value={city}
                                    onChange={(e) =>
                                        setCity(e.target.value)
                                    }
                                />
                            </div>
                        </div>

                        <div className="cab-input">
                            <span>📅</span>
                            <div>
                                <label>Pickup date</label>
                                <input
                                    type="date"
                                    min={today}
                                    value={date}
                                    onChange={(e) => setDate(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="cab-input">
                            <span>🛣️</span>
                            <div>
                                <label>Distance (km)</label>
                                <input
                                    type="number"
                                    min="1"
                                    placeholder="e.g. 25"
                                    value={km}
                                    onChange={(e) => setKm(e.target.value)}
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="cab-search-btn"
                            disabled={loading}
                        >
                            {loading ? "Searching..." : "Search Cabs →"}
                        </button>
                    </form>
                </div>
            </section>

            <section className="cab-results">
                {error && (
                    <div className="cab-error">
                        {error}
                    </div>
                )}

                {loading && <SearchLoader type="cab" />}

                {loading && (
                    <div className="cab-loading">
                        Searching for cabs...
                    </div>
                )}

                {!loading && cabs.length === 0 && !error && (
                    <div className="empty-cabs">
                        <div>🚕</div>
                        <h2>{searched ? "No cabs found" : "Search for a cab"}</h2>
                        <p>
                            {searched
                                ? "No cabs available in this city."
                                : "Enter your city (and distance for an exact fare) to find available cabs."}
                        </p>
                    </div>
                )}

                {!loading &&
                    cabs.map((cab) => (
                        <div
                            className="cab-card"
                            key={cab.cabId}
                        >
                            <div className="cab-info">
                                <div className="cab-logo">🚕</div>

                                <div>
                                    <h3>{cab.carModel}</h3>
                                    <span>{cab.operator}</span>
                                </div>
                            </div>

                            <div className="cab-details">
                                <div>
                                    <span>Type</span>
                                    <strong>{cab.cabType}</strong>
                                </div>

                                <div>
                                    <span>Capacity</span>
                                    <strong>{cab.capacity} Seats</strong>
                                </div>

                                <div>
                                    <span>Rating</span>
                                    <strong>⭐ {cab.rating}</strong>
                                </div>

                                <div>
                                    <span>Status</span>
                                    <strong>{cab.status}</strong>
                                </div>
                            </div>

                            <div className="cab-price">
                                <span>{distance ? `Fare for ${distance} km` : "Base Fare"}</span>
                                <strong>₹{distance ? tripFare(cab) : cab.baseFare}</strong>
                                <small>
                                    ₹{cab.baseFare} base + ₹{cab.farePerKm}/km
                                </small>

                                <button
                                    onClick={() =>
                                        navigate(
                                            `/single/cab/${cab.cabId}${detailQuery}`
                                        )
                                    }
                                >
                                    View Cab →
                                </button>
                            </div>
                        </div>
                    ))}
            </section>
        </div>
    );
};

export default Cabs;