// src/pages/Booking/components/PassengerControl.jsx
import { Minus, Plus } from "lucide-react";

export default function PassengerControl({
  passengers,
  maxPassengers,
  onDecrease,
  onIncrease,
  disabled,
}) {
  return (
    <div className="bk-passengers">
      <div>
        <span className="bk-label">Passengers</span>
        <small>
          {disabled ? "Choose a car first" : `This car seats up to ${maxPassengers}`}
        </small>
      </div>

      <div className="bk-stepper">
        <button
          type="button"
          onClick={onDecrease}
          disabled={disabled || passengers <= 1}
          aria-label="Fewer passengers"
        >
          <Minus size={16} />
        </button>
        <output aria-live="polite">{passengers}</output>
        <button
          type="button"
          onClick={onIncrease}
          disabled={disabled || passengers >= maxPassengers}
          aria-label="More passengers"
        >
          <Plus size={16} />
        </button>
      </div>
    </div>
  );
}
