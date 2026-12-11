import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { findSegment, segmentFare, getFullFare, normalizeStops } from "../utils/trainSegment";
import axios from "axios";
import "./SinglePage.css";
const API_URL = import.meta.env.VITE_API_URL;
const SinglePage = () => {
    const { service, id } = useParams();
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const qFrom = searchParams.get("from") || "";
    const qTo = searchParams.get("to") || "";
    const qDate = searchParams.get("date") || "";
    const qKm = Number(searchParams.get("km")) || 0;
    const qIn = searchParams.get("checkin") || "";
    const qOut = searchParams.get("checkout") || "";
    const qNights =
        qIn && qOut
            ? Math.round((new Date(`${qOut}T00:00:00`) - new Date(`${qIn}T00:00:00`)) / 86400000)
            : 0;
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    useEffect(() => {
        const fetchService = async () => {
            try {
                setLoading(true);
                
                setError("");
                let endpoint = "";
                switch (service) {
                    case "train":
                        endpoint = `${API_URL}/api/trains/${id}`;
                        break;
                    case "flight":
                        endpoint = `${API_URL}/api/flights/${id}`;
                        break;
                    case "bus":
                        endpoint = `${API_URL}/api/buses/${id}`;
                        break;
                    case "cab":
                        endpoint = `${API_URL}/api/cabs/${id}`;
                        break;
                    case "hotel":
                        endpoint = `${API_URL}/api/hotels/${id}`;
                        break;
                    default:
                        throw new Error("Invalid service type");
                }
                const response = await axios.get(endpoint, { withCredentials: true });
                const serviceData =
                    response.data.train ||
                    response.data.flight ||
                    response.data.bus ||
                    response.data.cab ||
                    response.data.hotel ||
                    response.data.data;
                setData(serviceData);
            } catch (err) {
                console.error(
                    "Single service error:",
                    err
                );
                setError(
                    err.response?.data?.message ||
                    err.message ||
                    "Unable to load service details"
                );
            } finally {
                setLoading(false);
            }
        };
        if (service && id) {
            fetchService();
        }
    }, [service, id]);
    if (loading) {
        return (
            <div className="single-page">
                <div className="single-loading">
                    Loading {service} details...
                </div>
            </div>
        );
    }
    if (error || !data) {
        return (
            <div className="single-page">
                <div className="single-error">
                    <div>
                        ❌
                    </div>
                    <h2>
                        Service Not Found
                    </h2>
                    <p>
                        {error ||
                            "Unable to find the requested service."}
                    </p>
                    <button
                        onClick={() =>
                            navigate(-1)
                        }
                    >
                        ← Go Back
                    </button>
                </div>
            </div>
        );
    }
    const getTitle = () => {
        switch (service) {
            case "train":
                return data.trainName;
            case "flight":
                return data.airline;
            case "bus":
                return data.busName;
            case "cab":
                return data.carModel;
            case "hotel":
                return data.name;
            default:
                return "Service Details";
        }
    };
    const getFare = (fareData) => {
        if (
            fareData !== null &&
            typeof fareData === "object"
        ) {
            return fareData?.fare ?? "N/A";
        }
        return fareData ?? "N/A";
    };
    return (
        <div className="single-page">
            {}
            <div className="single-header">
                <button
                    onClick={() =>
                        navigate(-1)
                    }
                >
                    ← Back
                </button>
                <div>
                    <span>
                        {service.toUpperCase()}
                    </span>
                    <h1>
                        {getTitle()}
                    </h1>
                </div>
            </div>
            <div className="single-container">
                {}
                {service === "train" && (
                    <TrainDetails data={data} from={qFrom} to={qTo} date={qDate} />
                )}
                {}
                {service === "flight" && (
                    <>
                        <div className="single-route">
                            <div>
                                <small>
                                    Departure
                                </small>
                                <h2>
                                    {data.departure || "--"}
                                </h2>
                                <strong>
                                    {data.sourceCode || "--"}
                                </strong>
                                <span>
                                    {data.source || "--"}
                                </span>
                            </div>
                            <div className="route-middle">
                                <span>
                                    {data.duration || "--"}
                                </span>
                                <div>
                                    ─────────✈️
                                </div>
                                <small>
                                    Direct
                                </small>
                            </div>
                            <div>
                                <small>
                                    Arrival
                                </small>
                                <h2>
                                    {data.arrival || "--"}
                                </h2>
                                <strong>
                                    {data.destinationCode || "--"}
                                </strong>
                                <span>
                                    {data.destination || "--"}
                                </span>
                            </div>
                        </div>
                        <div className="detail-grid">
                            {qDate && <Detail label="Travel Date" value={qDate} />}
                            <Detail
                                label="Flight Number"
                                value={data.flightNo}
                            />
                            <Detail
                                label="Airline"
                                value={data.airline}
                            />
                            <Detail
                                label="Aircraft"
                                value={data.aircraft}
                            />
                            <Detail
                                label="Baggage"
                                value={data.baggage}
                            />
                            <Detail
                                label="Operating Days"
                                value={
                                    Array.isArray(
                                        data.on_which_day
                                    )
                                        ? data.on_which_day.join(", ")
                                        : "-"
                                }
                            />
                        </div>
                        {}
                        <Section title="Classes & Fares">
                            <div className="card-grid">
                                {Object.entries(
                                    data.classes || {}
                                ).map(
                                    ([name, classData]) => {
                                        const fare =
                                            getFare(classData);
                                        return (
                                            <InfoCard
                                                key={name}
                                                title={name}
                                                value={`₹${fare}`}
                                                subtitle={
                                                    `${data.seatAvailability?.[name] ?? 0} seats available`
                                                }
                                            />
                                        );
                                    }
                                )}
                            </div>
                        </Section>
                    </>
                )}
                {}
                {service === "bus" && (
                    <BusDetails data={data} from={qFrom} to={qTo} date={qDate} />
                )}
                {}
                {service === "cab" && (
                    <>
                        <div className="detail-grid">
                            {qDate && <Detail label="Pickup Date" value={qDate} />}
                            {qKm > 0 && <Detail label="Trip Distance" value={`${qKm} km`} />}
                            {qKm > 0 && (
                                <Detail
                                    label="Estimated Trip Fare"
                                    value={`₹${(Number(data.baseFare) || 0) + qKm * (Number(data.farePerKm) || 0)}`}
                                />
                            )}
                            <Detail
                                label="Cab ID"
                                value={data.cabId}
                            />
                            <Detail
                                label="Operator"
                                value={data.operator}
                            />
                            <Detail
                                label="Cab Type"
                                value={data.cabType}
                            />
                            <Detail
                                label="Car Model"
                                value={data.carModel}
                            />
                            <Detail
                                label="City"
                                value={data.city}
                            />
                            <Detail
                                label="Driver"
                                value={data.driverName}
                            />
                            <Detail
                                label="Capacity"
                                value={data.capacity}
                            />
                            <Detail
                                label="Rating"
                                value={data.rating}
                            />
                            <Detail
                                label="Base Fare"
                                value={`₹${data.baseFare ?? 0}`}
                            />
                            <Detail
                                label="Fare / KM"
                                value={`₹${data.farePerKm ?? 0}`}
                            />
                            <Detail
                                label="Status"
                                value={data.status}
                            />
                        </div>
                    </>
                )}
                {}
                {service === "hotel" && (
                    <>
                        <div className="detail-grid">
                            {qIn && <Detail label="Check-in Date" value={qIn} />}
                            {qOut && <Detail label="Check-out Date" value={qOut} />}
                            {qNights > 0 && <Detail label="Nights" value={qNights} />}
                            <Detail
                                label="Hotel ID"
                                value={data.hotelId}
                            />
                            <Detail
                                label="Hotel Name"
                                value={data.name}
                            />
                            <Detail
                                label="City"
                                value={data.city}
                            />
                            <Detail
                                label="Area"
                                value={data.area}
                            />
                            <Detail
                                label="Stars"
                                value={`${data.stars ?? 0} ★`}
                            />
                            <Detail
                                label="Rating"
                                value={data.rating}
                            />
                            <Detail
                                label="Check In"
                                value={data.checkIn}
                            />
                            <Detail
                                label="Check Out"
                                value={data.checkOut}
                            />
                        </div>
                        <Section title="Rooms">
                            <div className="card-grid">
                                {Object.entries(
                                    data.rooms || {}
                                ).map(
                                    ([room, count]) => (
                                        <InfoCard
                                            key={room}
                                            title={room}
                                            value={`${count} rooms`}
                                        />
                                    )
                                )}
                            </div>
                        </Section>
                    </>
                )}
                {}
                <div className="single-action">
                    <button
                        onClick={() =>
                            navigate(
                                `/booking/${service}/${id}${searchParams.toString() ? `?${searchParams.toString()}` : ""}`
                            )
                        }
                    >
                        Book Now
                    </button>
                </div>
            </div>
        </div>
    );
};

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const TrainDetails = ({ data, from, to, date }) => {
    const stops = normalizeStops(data.stops);
    const seg = findSegment(data, from, to);
    const days = Array.isArray(data.on_which_day)
        ? data.on_which_day.map((d) => String(d).toLowerCase())
        : [];
    const runsDaily = days.some((d) => d.startsWith("daily") || d.startsWith("all"));
    const runs = (d) => runsDaily || days.some((x) => x.startsWith(d.toLowerCase()));
    const classEntries = Object.entries(data.classes || {});
    const depTime = seg ? seg.departure : data.departure;
    const arrTime = seg ? seg.arrival : data.arrival;
    const fromName = seg ? seg.fromStop.station : data.source;
    const toName = seg ? seg.toStop.station : data.destination;
    const dist = seg ? seg.distance : data.distance || 0;
    const dur = seg ? seg.duration || data.duration : data.duration;
    return (
        <>
            <div className="train-detail-hero">
                <div className="td-station">
                    <small>Departure</small>
                    <h2>{depTime || "--"}</h2>
                    <strong>{fromName || "--"}</strong>
                </div>
                <div className="td-middle">
                    <span className="td-duration">{dur || "--"}</span>
                    <div className="td-track"><i></i></div>
                    <small>
                        {dist} km
                        {seg
                            ? seg.stopsBetween > 0 ? ` • ${seg.stopsBetween} stops` : ""
                            : stops.length > 2 ? ` • ${stops.length - 2} stops` : ""}
                    </small>
                </div>
                <div className="td-station td-right">
                    <small>Arrival</small>
                    <h2>{arrTime || "--"}</h2>
                    <strong>{toName || "--"}</strong>
                </div>
            </div>
            {seg && (
                <p className="td-note">
                    Showing your journey {fromName} → {toName}
                    {date ? ` on ${date}` : ""}. Full route: {data.source} → {data.destination}.
                </p>
            )}
            <div className="td-meta">
                <div className="td-badge">
                    <span>Train No</span>
                    <strong>{data.trainNo || "-"}</strong>
                </div>
                <div className="td-days">
                    <span>Runs on</span>
                    <div>
                        {WEEK.map((d) => (
                            <b key={d} className={runs(d) ? "on" : ""}>{d}</b>
                        ))}
                    </div>
                </div>
            </div>
            <Section title={seg ? "Classes & Fares (for your journey)" : "Classes & Fares"}>
                {classEntries.length === 0 ? (
                    <p className="td-empty">No class information available.</p>
                ) : (
                    <div className="card-grid">
                        {classEntries.map(([name, fareData]) => {
                            const seats = data.seatAvailability?.[name] ?? 0;
                            const level = seats === 0 ? "none" : seats < 20 ? "low" : "ok";
                            const full = getFullFare(fareData);
                            const fare = seg ? segmentFare(full, data, seg) : full;
                            return (
                                <div className="class-card" key={name}>
                                    <div>
                                        <h3>{name}</h3>
                                        <span className={`seat-pill ${level}`}>
                                            {seats === 0 ? "Waitlist / Sold out" : `${seats} seats available`}
                                        </span>
                                    </div>
                                    <strong>₹{fare}</strong>
                                </div>
                            );
                        })}
                    </div>
                )}
            </Section>
            <Section title={`Route & Stops (${stops.length})`}>
                {stops.length === 0 ? (
                    <p className="td-empty">
                        Stop details are not available for this train. The train API
                        did not return a <code>stops</code> list for train {data.trainNo}.
                    </p>
                ) : (
                    <StopsTimeline stops={stops} seg={seg} />
                )}
            </Section>
        </>
    );
};
const StopsTimeline = ({ stops, seg }) => (
    <ol className="timeline">
        {stops.map((stop, i) => {
            const first = i === 0;
            const last = i === stops.length - 1;
            const inLeg = seg ? i >= seg.fromIndex && i <= seg.toIndex : true;
            const tag = seg && i === seg.fromIndex ? "Boarding" : seg && i === seg.toIndex ? "Deboarding" : first ? "Origin" : last ? "Destination" : "";
            return (
                <li key={i} className={`tl-item${first ? " first" : ""}${last ? " last" : ""}${inLeg ? "" : " dim"}`}>
                    <span className="tl-dot"></span>
                    <div className="tl-body">
                        <div className="tl-top">
                            <strong>{stop.station}</strong>
                            {tag && <em>{tag}</em>}
                        </div>
                        <div className="tl-times">
                            <span><small>Arr</small>{first ? "—" : stop.arrival || "--"}</span>
                            <span><small>Dep</small>{last ? "—" : stop.departure || "--"}</span>
                            {stop.distance !== undefined && <span><small>Dist</small>{stop.distance ?? 0} km</span>}
                            {Number(stop.halt) > 0 && <span><small>Halt</small>{stop.halt} min</span>}
                            {Number(stop.platform) > 0 && <span><small>PF</small>{stop.platform}</span>}
                        </div>
                    </div>
                </li>
            );
        })}
    </ol>
);
const BusDetails = ({ data, from, to, date }) => {
    const stops = normalizeStops(data.stops);
    const seg = findSegment(data, from, to);
    const days = Array.isArray(data.on_which_day) ? data.on_which_day.map((d) => String(d).toLowerCase()) : [];
    const runsDaily = days.some((d) => d.startsWith("daily") || d.startsWith("all"));
    const runs = (d) => days.length === 0 || runsDaily || days.some((x) => x.startsWith(d.toLowerCase()));
    const fareEntries = Object.entries(data.fare || {});
    const amenities = Array.isArray(data.amenities) ? data.amenities : [];
    return (
        <>
            <div className="train-detail-hero">
                <div className="td-station">
                    <small>Departure</small>
                    <h2>{(seg ? seg.departure : data.departure) || "--"}</h2>
                    <strong>{(seg ? seg.fromStop.station : data.source) || "--"}</strong>
                </div>
                <div className="td-middle">
                    <span className="td-duration">{(seg ? seg.duration || data.duration : data.duration) || "--"}</span>
                    <div className="td-track"><i></i></div>
                    <small>
                        {seg ? seg.distance : data.distance || 0} km
                        {seg ? (seg.stopsBetween > 0 ? ` • ${seg.stopsBetween} stops` : "") : stops.length > 2 ? ` • ${stops.length - 2} stops` : ""}
                    </small>
                </div>
                <div className="td-station td-right">
                    <small>Arrival</small>
                    <h2>{(seg ? seg.arrival : data.arrival) || "--"}</h2>
                    <strong>{(seg ? seg.toStop.station : data.destination) || "--"}</strong>
                </div>
            </div>
            {seg && (
                <p className="td-note">
                    Showing your journey {seg.fromStop.station} → {seg.toStop.station}
                    {date ? ` on ${date}` : ""}. Full route: {data.source} → {data.destination}.
                </p>
            )}
            <div className="detail-grid">
                <Detail label="Bus Number" value={data.busNo} />
                <Detail label="Operator" value={data.operator} />
                <Detail label="Bus Type" value={data.busType} />
                <Detail label="Total Seats" value={data.totalSeats} />
                <Detail label="Available Seats" value={data.availableSeats} />
                <Detail label="Rating" value={data.rating} />
            </div>
            <div className="td-meta">
                <div className="td-days" style={{ flex: 1 }}>
                    <span>Runs on</span>
                    <div>{WEEK.map((d) => <b key={d} className={runs(d) ? "on" : ""}>{d}</b>)}</div>
                </div>
            </div>
            <Section title={seg ? "Fare (for your journey)" : "Fare"}>
                <div className="card-grid">
                    {fareEntries.map(([name, f]) => {
                        const full = getFullFare(f);
                        return <InfoCard key={name} title={name} value={`₹${seg ? segmentFare(full, data, seg) : full}`} />;
                    })}
                </div>
            </Section>
            {amenities.length > 0 && (
                <Section title="Amenities">
                    <div className="tag-list">
                        {amenities.map((item, i) => (
                            <span key={i}>{typeof item === "object" ? JSON.stringify(item) : item}</span>
                        ))}
                    </div>
                </Section>
            )}
            <Section title={`Route & Stops (${stops.length})`}>
                {stops.length === 0 ? (
                    <p className="td-empty">Stop details are not available for this bus. The bus API did not return a <code>stops</code> list for {data.busNo}.</p>
                ) : (
                    <StopsTimeline stops={stops} seg={seg} />
                )}
            </Section>
        </>
    );
};
const Detail = ({
    label,
    value
}) => {
    let displayValue = value;
    if (
        value !== null &&
        typeof value === "object"
    ) {
        if (Array.isArray(value)) {
            displayValue = value.join(", ");
        } else {
            displayValue = Object.entries(value)
                .map(([key, val]) => {
                    if (
                        val !== null &&
                        typeof val === "object"
                    ) {
                        return `${key}: ${JSON.stringify(val)}`;
                    }
                    return `${key}: ${val}`;
                })
                .join(" | ");
        }
    }
    if (
        displayValue === null ||
        displayValue === undefined ||
        displayValue === ""
    ) {
        displayValue = "-";
    }
    return (
        <div className="detail-box">
            <span>
                {label}
            </span>
            <strong>
                {displayValue}
            </strong>
        </div>
    );
};
const Section = ({
    title,
    children
}) => {
    return (
        <section className="single-section">
            <h2>
                {title}
            </h2>
            {children}
        </section>
    );
};
const InfoCard = ({
    title,
    value,
    subtitle
}) => {
    let displayValue = value;
    if (
        value !== null &&
        typeof value === "object"
    ) {
        if (Array.isArray(value)) {
            displayValue = value.join(", ");
        } else {
            displayValue = Object.entries(value)
                .map(([key, val]) =>
                    `${key}: ${val}`
                )
                .join(" | ");
        }
    }
    return (
        <div className="info-card">
            <div>
                <h3>
                    {title}
                </h3>
                {subtitle && (
                    <span>
                        {subtitle}
                    </span>
                )}
            </div>
            <strong>
                {displayValue ?? "-"}
            </strong>
        </div>
    );
};
export default SinglePage;