import { useNavigate } from "react-router-dom";
import {
  CalendarCheck,
  CarFront,
  Users,
  Clock3,
  ArrowUpRight,
  ArrowRight,
  FileWarning,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  MapPin,
} from "lucide-react";

import "./style/VendorDashboard.css";

const stats = [
  {
    title: "Total Bookings",
    value: "124",
    change: "+12.5%",
    description: "Compared to last month",
    icon: CalendarCheck,
    color: "purple",
  },
  {
    title: "My Vehicles",
    value: "08",
    change: "06 Active",
    description: "2 under verification",
    icon: CarFront,
    color: "blue",
  },
  {
    title: "My Drivers",
    value: "12",
    change: "10 Active",
    description: "2 under verification",
    icon: Users,
    color: "green",
  },
  {
    title: "Pending Bookings",
    value: "04",
    change: "Requires action",
    description: "New booking requests",
    icon: Clock3,
    color: "orange",
  },
];

const recentBookings = [
  {
    id: "#MZ-1024",
    customer: "Rahul Sharma",
    route: "Ludhiana → Chandigarh",
    date: "30 Dec 2026",
    vehicle: "Swift Dzire",
    amount: "₹2,400",
    status: "Confirmed",
  },
  {
    id: "#MZ-1023",
    customer: "Aman Verma",
    route: "Jalandhar → Amritsar",
    date: "30 Dec 2026",
    vehicle: "Toyota Innova",
    amount: "₹3,800",
    status: "Pending",
  },
  {
    id: "#MZ-1022",
    customer: "Simran Kaur",
    route: "Phagwara → Delhi",
    date: "29 Dec 2026",
    vehicle: "Hyundai Aura",
    amount: "₹5,200",
    status: "Completed",
  },
  {
    id: "#MZ-1021",
    customer: "Harpreet Singh",
    route: "Ludhiana → Patiala",
    date: "29 Dec 2026",
    vehicle: "Maruti Ertiga",
    amount: "₹2,100",
    status: "Cancelled",
  },
];

const documentAlerts = [
  {
    name: "Vehicle Insurance",
    vehicle: "Swift Dzire - PB10AB1234",
    expiry: "Expires in 5 days",
    severity: "critical",
  },
  {
    name: "Driving Licence",
    vehicle: "Driver: Aman Singh",
    expiry: "Expires in 18 days",
    severity: "warning",
  },
  {
    name: "Vehicle Permit",
    vehicle: "Toyota Innova - PB08CD5678",
    expiry: "Expires in 25 days",
    severity: "warning",
  },
];

const fleetStatus = [
  {
    name: "Verified Vehicles",
    count: 6,
    total: 8,
    color: "green",
  },
  {
    name: "Pending Verification",
    count: 2,
    total: 8,
    color: "orange",
  },
];

function VendorDashboard() {
  return (
    <div className="vendor-dashboard">

      {/* PAGE HEADER */}
      <section className="vd-welcome">
        <div>
          <span className="vd-eyebrow">VENDOR OVERVIEW</span>
          <h2>Welcome back, Vendor 👋</h2>
          <p>
            Here's what's happening with your business today.
          </p>
        </div>

        <div className="vd-date">
          <CalendarCheck size={16} />
          <span>30 December 2026</span>
        </div>
      </section>

      {/* STATISTICS */}
      <section className="vd-stats-grid">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article className="vd-stat-card" key={stat.title}>
              <div className="vd-stat-top">
                <div className={`vd-stat-icon ${stat.color}`}>
                  <Icon size={21} />
                </div>

                <span className="vd-stat-change">
                  {stat.change}
                </span>
              </div>

              <div className="vd-stat-value">
                {stat.value}
              </div>

              <h3>{stat.title}</h3>
              <p>{stat.description}</p>
            </article>
          );
        })}
      </section>

      {/* MAIN GRID */}
      <section className="vd-main-grid">

        {/* RECENT BOOKINGS */}
        <div className="vd-panel vd-bookings-panel">
          <div className="vd-panel-header">
            <div>
              <h3>Recent Bookings</h3>
              <p>Latest activity from your bookings</p>
            </div>

            <button
              className="vd-text-button"
              onClick={() => navigate("/vendor/bookings")}
            >
              View all <ArrowRight size={15} />
            </button>
          </div>

          <div className="vd-table-wrapper">
            <table className="vd-bookings-table">
              <thead>
                <tr>
                  <th>Booking ID</th>
                  <th>Customer & Route</th>
                  <th>Vehicle</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {recentBookings.map((booking) => (
                  <tr key={booking.id}>
                    <td className="vd-booking-id">
                      {booking.id}
                      <span>{booking.date}</span>
                    </td>

                    <td>
                      <strong>{booking.customer}</strong>
                      <span className="vd-route">
                        <MapPin size={12} />
                        {booking.route}
                      </span>
                    </td>

                    <td>{booking.vehicle}</td>

                    <td className="vd-amount">
                      {booking.amount}
                    </td>

                    <td>
                      <span
                        className={`vd-status vd-status-${booking.status.toLowerCase()}`}
                      >
                        {booking.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* FLEET STATUS */}
        <div className="vd-panel vd-fleet-panel">
          <div className="vd-panel-header">
            <div>
              <h3>Fleet Verification</h3>
              <p>Your vehicle verification status</p>
            </div>

            <CarFront size={21} />
          </div>

          <div className="vd-fleet-total">
            <strong>08</strong>
            <span>Total Vehicles</span>
          </div>

          {fleetStatus.map((item) => (
            <div className="vd-fleet-item" key={item.name}>
              <div className="vd-fleet-item-heading">
                <span>{item.name}</span>
                <strong>{item.count}</strong>
              </div>

              <div className="vd-progress-track">
                <div
                  className={`vd-progress-fill ${item.color}`}
                  style={{
                    width: `${(item.count / item.total) * 100}%`,
                  }}
                />
              </div>
            </div>
          ))}

          <button
            className="vd-outline-button"
            onClick={() => window.location.assign("/vendor/vehicles")}
          >
            Manage Vehicles <ArrowUpRight size={15} />
          </button>
        </div>
      </section>

      {/* BOTTOM GRID */}
      <section className="vd-bottom-grid">

        {/* DOCUMENT ALERTS */}
        <div className="vd-panel">
          <div className="vd-panel-header">
            <div>
              <h3>Document Expiry Alerts</h3>
              <p>Documents that need your attention</p>
            </div>

            <FileWarning size={21} />
          </div>

          <div className="vd-alert-list">
            {documentAlerts.map((alert) => (
              <div className="vd-alert-item" key={alert.name}>
                <div className={`vd-alert-icon ${alert.severity}`}>
                  <AlertCircle size={19} />
                </div>

                <div className="vd-alert-info">
                  <strong>{alert.name}</strong>
                  <span>{alert.vehicle}</span>
                  <small className={alert.severity}>
                    {alert.expiry}
                  </small>
                </div>

                <ArrowRight size={16} className="vd-alert-arrow" />
              </div>
            ))}
          </div>

          <button
            className="vd-text-button vd-documents-link"
            onClick={() => window.location.assign("/vendor/documents")}
          >
            View all documents <ArrowRight size={15} />
          </button>
        </div>

        {/* BUSINESS SUMMARY */}
        <div className="vd-panel vd-summary-panel">
          <div className="vd-panel-header">
            <div>
              <h3>Business Summary</h3>
              <p>Your current performance overview</p>
            </div>

            <TrendingUp size={21} />
          </div>

          <div className="vd-summary-row">
            <span>Completed Bookings</span>
            <strong>86</strong>
          </div>

          <div className="vd-summary-row">
            <span>Confirmed Bookings</span>
            <strong>24</strong>
          </div>

          <div className="vd-summary-row">
            <span>Cancelled Bookings</span>
            <strong>10</strong>
          </div>

          <div className="vd-summary-row">
            <span>Vehicle Approval</span>
            <span className="vd-summary-approved">
              <CheckCircle2 size={15} />
              75%
            </span>
          </div>

          <div className="vd-summary-note">
            <CheckCircle2 size={17} />
            <span>
              Keep your vehicle and driver documents updated
              to avoid booking restrictions.
            </span>
          </div>
        </div>

      </section>
    </div>
  );
}

export default VendorDashboard;
