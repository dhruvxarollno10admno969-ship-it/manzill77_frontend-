// src/pages/Booking/components/BookingSteps.jsx
import { Check } from "lucide-react";

const STEPS = ["Route", "Ride", "Schedule", "Confirm"];

/** Progress tracker. `done` is a list of booleans for the first 3 steps. */
export default function BookingSteps({ done }) {
  const current = done.findIndex((isDone) => !isDone);
  const active = current === -1 ? STEPS.length - 1 : current;

  return (
    <ol className="bk-steps" aria-label="Booking progress">
      {STEPS.map((label, index) => {
        const complete = index < done.length && done[index];
        const state = complete ? "is-done" : index === active ? "is-active" : "";

        return (
          <li
            key={label}
            className={`bk-step ${state}`}
            aria-current={index === active ? "step" : undefined}
          >
            <span className="bk-step-dot">
              {complete ? <Check size={13} strokeWidth={3} /> : index + 1}
            </span>
            <span className="bk-step-label">{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
