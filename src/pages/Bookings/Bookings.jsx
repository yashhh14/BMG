import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./Bookings.css";
import HomeBg from "../../assets/hero_background.png";

const API_URL = import.meta.env.VITE_API_URL;
const Bookings = () => {
    const navigate = useNavigate();
    const [bookings, setBookings] = useState({
        trains: [],
        flights: [],
        buses: [],
        cabs: [],
        hotels: []
    });

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        fetchBookings();
    }, []);

    const fetchBookings = async () => {
        try {

            setLoading(true);
            setError("");

            const response = await axios.get(
                `${API_URL}/api/me`,
                {
                    withCredentials: true
                }
            );
            const user = response.data.user;

            setBookings({
                trains: user?.booking?.trains || [],
                flights: user?.booking?.flights || [],
                buses: user?.booking?.buses || [],
                cabs: user?.booking?.cabs || [],
                hotels: user?.booking?.hotels || []
            });

        } catch (err) {


            if (err.response?.status === 401) {
                setError("Please login to view your bookings.");
            } else {
                setError(
                    err.response?.data?.message ||
                    "Unable to load bookings"
                );
            }

        } finally {
            setLoading(false);
        }
    };



    const getAllBookings = () => {
        return [
            ...(Array.isArray(bookings.trains) ? bookings.trains : [])
                .map(item => ({ ...item, service: "train" })),

            ...(Array.isArray(bookings.flights) ? bookings.flights : [])
                .map(item => ({ ...item, service: "flight" })),

            ...(Array.isArray(bookings.buses) ? bookings.buses : [])
                .map(item => ({ ...item, service: "bus" })),

            ...(Array.isArray(bookings.cabs) ? bookings.cabs : [])
                .map(item => ({ ...item, service: "cab" })),

            ...(Array.isArray(bookings.hotels) ? bookings.hotels : [])
                .map(item => ({ ...item, service: "hotel" }))
        ];
    };



    const allBookings = getAllBookings();


    const getServiceIcon = (service) => {

        switch (service) {

            case "train":
                return "🚆";

            case "flight":
                return "✈️";

            case "bus":
                return "🚌";

            case "cab":
                return "🚕";

            case "hotel":
                return "🏨";

            default:
                return "🎫";
        }
    };


    const getServiceName = (service) => {

        switch (service) {

            case "train":
                return "Train";

            case "flight":
                return "Flight";

            case "bus":
                return "Bus";

            case "cab":
                return "Cab";

            case "hotel":
                return "Hotel";

            default:
                return "Booking";
        }
    };


    // Date the booking was made (a real timestamp, shown in local time)
    const formatDate = (date) => {

        if (!date) {
            return "-";
        }

        return new Date(date).toLocaleDateString(
            "en-IN",
            {
                day: "2-digit",
                month: "short",
                year: "numeric"
            }
        );
    };


    // Travel / check-in / check-out dates are stored as plain calendar dates
    // (UTC midnight), so format them in UTC to avoid showing the wrong day.
    const formatTravelDate = (date) => {

        if (!date) {
            return "-";
        }

        return new Date(date).toLocaleDateString(
            "en-IN",
            {
                day: "2-digit",
                month: "short",
                year: "numeric",
                timeZone: "UTC"
            }
        );
    };


    // Today as YYYY-MM-DD in the user's local time zone
    const getTodayString = () => {
        const d = new Date();
        d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
        return d.toISOString().split("T")[0];
    };


    // Works out what to show in the status badge.
    // A confirmed booking whose travel date (or hotel check-out date)
    // is before today is shown as "Journey Completed".

    const getDisplayStatus = (booking) => {
        const status = (booking.status || "confirmed").toLowerCase();

        if (status === "cancelled" || status === "pending") {
            return { className: status, label: status };
        }

        const endDate =
            booking.service === "hotel"
                ? booking.checkOutDate || booking.journeyDate
                : booking.journeyDate;

        if (endDate) {
            const parsedDate = new Date(endDate);

            // Prevent invalid dates from crashing the page
            if (!Number.isNaN(parsedDate.getTime())) {
                const endDay = parsedDate.toISOString().split("T")[0];

                if (endDay < getTodayString()) {
                    return {
                        className: "completed",
                        label: "Journey Completed"
                    };
                }
            }
        }

        return { className: status, label: status };
    };



    const handleExplore = () => {
        navigate("/");
    };


    return (
        <div
            className="bookings-page"
            style={{
                backgroundImage: `url(${HomeBg})`
            }}
        >

            <div className="bookings-header">

                <span>🎫</span>

                <div>
                    <h1>My Bookings</h1>

                    <p>
                        Manage all your upcoming and previous journeys.
                    </p>
                </div>

            </div>

            {loading && (
                <div className="empty-bookings">

                    <div className="empty-icon">
                        ⏳
                    </div>

                    <h2>Loading bookings...</h2>

                    <p>
                        Please wait while we fetch your bookings.
                    </p>

                </div>
            )}


            {!loading && error && (
                <div className="empty-bookings">

                    <div className="empty-icon">
                        🔐
                    </div>

                    <h2>{error}</h2>

                    <button onClick={() => navigate("/login")}>
                        Login →
                    </button>

                </div>
            )}


            {!loading &&
                !error &&
                allBookings.length === 0 && (

                    <div className="empty-bookings">

                        <div className="empty-icon">
                            🎫
                        </div>

                        <h2>No bookings yet</h2>

                        <p>
                            Your booked flights, trains, buses, cabs
                            and hotels will appear here.
                        </p>

                        <button onClick={handleExplore}>
                            Explore Services →
                        </button>

                    </div>
                )}


            {!loading &&
                !error &&
                allBookings.length > 0 && (

                    <div className="bookings-list">

                        {allBookings.map((booking, index) => (

                            <div
                                className="booking-card"
                                key={
                                    booking.bookingId ||
                                    `${booking.service}-${index}`
                                }
                            >

                                <div className="booking-card-header">

                                    <div className="booking-service">

                                        <span className="service-icon">
                                            {getServiceIcon(
                                                booking.service
                                            )}
                                        </span>

                                        <div>

                                            <h2>
                                                {getServiceName(
                                                    booking.service
                                                )}
                                            </h2>

                                            <p>
                                                Booking ID:{" "}
                                                <strong>
                                                    {booking.bookingId}
                                                </strong>
                                            </p>

                                        </div>

                                    </div>


                                    <span
                                        className={`booking-status ${getDisplayStatus(booking).className}`}
                                    >
                                        {getDisplayStatus(booking).label}
                                    </span>

                                </div>


                                <div className="booking-details">

                                    <div>
                                        <span>Service ID</span>

                                        <strong>
                                            {booking.serviceId || "-"}
                                        </strong>
                                    </div>


                                    {booking.fromStation && booking.toStation && (
                                        <div>
                                            <span>Route</span>

                                            <strong>
                                                {booking.fromStation} → {booking.toStation}
                                            </strong>
                                        </div>
                                    )}


                                    {booking.journeyDate && (
                                        <div>
                                            <span>Travel Date</span>

                                            <strong>
                                                {formatTravelDate(
                                                    booking.journeyDate
                                                )}
                                            </strong>
                                        </div>
                                    )}


                                    {booking.checkInDate && (
                                        <div>
                                            <span>Check-in</span>

                                            <strong>
                                                {formatTravelDate(
                                                    booking.checkInDate
                                                )}
                                            </strong>
                                        </div>
                                    )}


                                    {booking.checkOutDate && (
                                        <div>
                                            <span>Check-out</span>

                                            <strong>
                                                {formatTravelDate(
                                                    booking.checkOutDate
                                                )}
                                            </strong>
                                        </div>
                                    )}


                                    {booking.distanceKm > 0 && (
                                        <div>
                                            <span>Distance</span>

                                            <strong>
                                                {booking.distanceKm} km
                                            </strong>
                                        </div>
                                    )}


                                    <div>
                                        <span>Passengers</span>

                                        <strong>
                                            {booking.passengers || 1}
                                        </strong>
                                    </div>


                                    {booking.selectedClass && (
                                        <div>
                                            <span>Class</span>

                                            <strong>
                                                {booking.selectedClass}
                                            </strong>
                                        </div>
                                    )}


                                    {booking.selectedBusType && (
                                        <div>
                                            <span>Bus Type</span>

                                            <strong>
                                                {booking.selectedBusType}
                                            </strong>
                                        </div>
                                    )}


                                    {booking.selectedRoom && (
                                        <div>
                                            <span>Room</span>

                                            <strong>
                                                {booking.selectedRoom}
                                            </strong>
                                        </div>
                                    )}


                                    <div>
                                        <span>Total Fare</span>

                                        <strong>
                                            ₹
                                            {Number(
                                                booking.totalFare || 0
                                            ).toLocaleString("en-IN")}
                                        </strong>
                                    </div>


                                    <div>
                                        <span>Booked On</span>

                                        <strong>
                                            {formatDate(
                                                booking.bookedAt
                                            )}
                                        </strong>
                                    </div>

                                </div>

                            </div>

                        ))}

                    </div>
                )}

        </div>
    );
};

export default Bookings;
