// src/pages/Booking/components/DateTimeSection.jsx
import { CalendarDays, Clock3, Undo2 } from "lucide-react";
import {
  getEarliestTimeToday,
  getLocalToday,
  MIN_LEAD_MINUTES,
} from "../utils/bookingValidation";

const pad = (n) => String(n).padStart(2, "0");
const toInputDate = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const nextDay = (isoDate) => {
  const d = new Date(`${isoDate}T00:00:00`);
  d.setDate(d.getDate() + 1);
  return toInputDate(d);
};

const shortDate = (value) =>
  new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

export default function DateTimeSection({
  date,
  time,
  returnTime,
  isRoadTrip,
  onDateChange,
  onTimeChange,
  onReturnTimeChange,
}) {
  const today = getLocalToday();
  const tomorrow = nextDay(today);
  const isToday = date === today;
  const isOther = date && date !== today && date !== tomorrow;

  const setDate = (value) => onDateChange({ target: { value } });

  return (
    <div className="bk-schedule">
      <div className="bk-field">
        <span className="bk-label">Pickup date</span>
        <div className="bk-chips">
          <button
            type="button"
            className={isToday ? "is-active" : ""}
            onClick={() => setDate(today)}
          >
            Today
          </button>
          <button
            type="button"
            className={date === tomorrow ? "is-active" : ""}
            onClick={() => setDate(tomorrow)}
          >
            Tomorrow
          </button>
          <label className={`bk-chip-date ${isOther ? "is-active" : ""}`}>
            <CalendarDays size={15} />
            <span>{isOther ? shortDate(date) : "Pick a date"}</span>
            <input
              type="date"
              min={today}
              value={date}
              onChange={onDateChange}
              aria-label="Pickup date"
            />
          </label>
        </div>
      </div>

      <div className={`bk-time-grid ${isRoadTrip ? "has-return" : ""}`}>
        <label className="bk-field">
          <span className="bk-label">Pickup time</span>
          <span className="bk-input-icon">
            <Clock3 size={16} />
            <input
              type="time"
              value={time}
              min={isToday ? getEarliestTimeToday() : undefined}
              onChange={onTimeChange}
              required
            />
          </span>
        </label>

        {isRoadTrip && (
          <label className="bk-field">
            <span className="bk-label">Return pickup time</span>
            <span className="bk-input-icon">
              <Undo2 size={16} />
              <input
                type="time"
                value={returnTime}
                min={time || undefined}
                onChange={onReturnTimeChange}
                required
              />
            </span>
          </label>
        )}
      </div>

      {(isToday || isRoadTrip) && (
        <p className="bk-hint">
          {isToday && `Same-day rides need at least ${MIN_LEAD_MINUTES} minutes' notice. `}
          {isRoadTrip && "Round trips return the same day, after your pickup time."}
        </p>
      )}
    </div>
  );
}
