import "./Hotels.css";
import { useState, useEffect } from "react";
import axios from "axios";
import { useNavigate, useSearchParams } from "react-router-dom";
import ServiceMenu from "../../components/ServiceMenu/ServiceMenu";
import SearchLoader from "../../components/SearchLoader/SearchLoader";
import PageLoader from "../../components/PageLoader/PageLoader";

const API_URL = import.meta.env.VITE_API_URL;
const Hotels = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const [city, setCity] = useState(searchParams.get("city") || "");
    const [checkIn, setCheckIn] = useState(searchParams.get("checkin") || "");
    const [checkOut, setCheckOut] = useState(searchParams.get("checkout") || "");
    const [today] = useState(() => {
        const d = new Date();
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    });
    const [searched, setSearched] = useState(false);
    const [hotels, setHotels] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const fetchHotels = async (cityValue, instant = false) => {
        const startTime = Date.now();
        try {
            setLoading(true);
            setError("");
            setHotels([]);
            const response = await axios.get(`${API_URL}/api/hotels`, {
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
            setHotels(response.data.hotels || []);
            setSearched(true);
        } catch (err) {
            console.error(err);
            setError(
                err.response?.data?.message ||
                "Unable to search hotels"
            );
        } finally {
            setLoading(false);
        }
    };
    const searchHotels = (e) => {
        e.preventDefault();
        if (!city) {
            setError("Please enter a city");
            return;
        }
        if (checkIn && checkOut && checkOut <= checkIn) {
            setError("Check-out must be after check-in");
            return;
        }
        const next = { city };
        if (checkIn) next.checkin = checkIn;
        if (checkOut) next.checkout = checkOut;
        setSearchParams(next, { replace: true });
        fetchHotels(city);
    };
    useEffect(() => {
        const savedCity = searchParams.get("city");
        if (savedCity) {
            // eslint-disable-next-line react-hooks/set-state-in-effect
            fetchHotels(savedCity, true);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const sIn = searchParams.get("checkin") || "";
    const sOut = searchParams.get("checkout") || "";
    const nights =
        sIn && sOut
            ? Math.round((new Date(`${sOut}T00:00:00`) - new Date(`${sIn}T00:00:00`)) / 86400000)
            : 0;
    const detailQuery = (() => {
        const q = new URLSearchParams();
        if (sIn) q.set("checkin", sIn);
        if (sOut) q.set("checkout", sOut);
        const str = q.toString();
        return str ? `?${str}` : "";
    })();
    return (
        <div className="hotels-page">
            {loading && <PageLoader type="hotel" />}

            <section className="hotel-hero">
                <div className="hotel-overlay"></div>

                <div className="hotel-content">
                    <p className="hotel-tag">🏨 FIND YOUR STAY</p>

                    <h1>
                        Stay Somewhere
                        <span> Amazing</span>
                    </h1>

                    <p>
                        Discover comfortable hotels and
                        find the perfect stay for your journey.
                    </p>

                    <ServiceMenu />

                    <form
                        className="hotel-search"
                        onSubmit={searchHotels}
                    >
                        <div className="hotel-input">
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

                        <div className="hotel-input">
                            <span>📅</span>
                            <div>
                                <label>Check-in</label>
                                <input
                                    type="date"
                                    min={today}
                                    value={checkIn}
                                    onChange={(e) => setCheckIn(e.target.value)}
                                />
                            </div>
                        </div>

                        <div className="hotel-input">
                            <span>📅</span>
                            <div>
                                <label>Check-out</label>
                                <input
                                    type="date"
                                    min={checkIn || today}
                                    value={checkOut}
                                    onChange={(e) => setCheckOut(e.target.value)}
                                />
                            </div>
                        </div>

                        <button
                            type="submit"
                            className="hotel-search-btn"
                            disabled={loading}
                        >
                            {loading
                                ? "Searching..."
                                : "Search Hotels →"}
                        </button>
                    </form>
                </div>
            </section>

            <section className="hotel-results">
                {error && (
                    <div className="hotel-error">
                        {error}
                    </div>
                )}

                {loading && <SearchLoader type="hotel" />}

                {loading && (
                    <div className="hotel-loading">
                        Searching for hotels...
                    </div>
                )}

                {!loading && hotels.length === 0 && !error && (
                    <div className="empty-hotels">
                        <div>🏨</div>
                        <h2>{searched ? "No hotels found" : "Search for a hotel"}</h2>
                        <p>
                            {searched
                                ? "No hotels available in this city."
                                : "Enter your city and stay dates to find available hotels."}
                        </p>
                    </div>
                )}

                {!loading &&
                    hotels.map((hotel) => (
                        <div
                            className="hotel-card"
                            key={hotel.hotelId}
                        >
                            <div className="hotel-image">
                                {hotel.images?.[0] ? (
                                    <img
                                        src={hotel.images[0]}
                                        alt={hotel.name}
                                    />
                                ) : (
                                    <span>🏨</span>
                                )}
                            </div>

                            <div className="hotel-info">
                                <h3>{hotel.name}</h3>

                                <span>
                                    📍 {hotel.area}, {hotel.city}
                                </span>

                                <div className="hotel-rating">
                                    ⭐ {hotel.rating}

                                    <span>
                                        {hotel.stars} Star
                                    </span>
                                </div>

                                <p>
                                    {hotel.amenities
                                        ?.slice(0, 4)
                                        .join(" • ")}
                                </p>
                            </div>

                            <div className="hotel-details">
                                {nights > 0 && (
                                    <div className="hotel-stay">
                                        {sIn} → {sOut} · {nights} night{nights === 1 ? "" : "s"}
                                    </div>
                                )}
                                <span>Check-in time</span>
                                <strong>{hotel.checkIn}</strong>

                                <span>Check-out time</span>
                                <strong>{hotel.checkOut}</strong>
                            </div>

                            <div className="hotel-action">
                                <span>Available Rooms</span>

                                <strong>
                                    {typeof hotel.rooms === "object"
                                        ? Object.values(hotel.rooms).reduce(
                                            (total, room) =>
                                                total +
                                                (Number(room) || 0),
                                            0
                                        )
                                        : hotel.rooms ?? "N/A"}
                                </strong>

                                <button
                                    onClick={() =>
                                        navigate(
                                            `/single/hotel/${hotel.hotelId}${detailQuery}`
                                        )
                                    }
                                >
                                    View Hotel →
                                </button>
                            </div>
                        </div>
                    ))}
            </section>
        </div>
    );
};

export default Hotels;