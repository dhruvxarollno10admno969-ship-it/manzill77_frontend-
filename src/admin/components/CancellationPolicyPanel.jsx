import { useEffect, useMemo, useState } from "react";
import { Ban, Plus, Trash2, Save, RotateCcw } from "lucide-react";
import { apiRequest } from "../../lib/api";
import { formatCurrency } from "../../lib/format";

const MAX_TIERS = 6;
const EXAMPLE_FARE = 1000;

function tierLabel(tiers, index) {
  const tier = tiers[index];
  const upper = index > 0 ? tiers[index - 1].hoursBefore : null;
  if (upper === null) return `${tier.hoursBefore}+ hours before pickup`;
  if (Number(tier.hoursBefore) === 0) return `Less than ${upper} hours before pickup`;
  return `${tier.hoursBefore}–${upper} hours before pickup`;
}

const toForm = (policy) => ({
  enabled: policy.enabled !== false,
  freeWhilePending: policy.freeWhilePending !== false,
  minimumCharge: String(policy.minimumCharge ?? 0),
  tiers: (policy.tiers || []).map((tier) => ({
    hoursBefore: String(tier.hoursBefore),
    percent: String(tier.percent),
  })),
});

/**
 * Admin editor for the live cancellation policy. Saved through the backend,
 * which validates it and uses it to charge cancellations.
 */
function CancellationPolicyPanel() {
  const [saved, setSaved] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    let active = true;
    apiRequest("/api/admin/cancellation-policy")
      .then(({ policy }) => {
        if (!active) return;
        setSaved(policy);
        setForm(toForm(policy));
      })
      .catch((error) => active && setMessage({ type: "error", text: error.message }))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  const dirty = useMemo(
    () => Boolean(form && saved) && JSON.stringify(form) !== JSON.stringify(toForm(saved)),
    [form, saved]
  );

  // Tiers shown sorted, the way the backend will apply them.
  const preview = useMemo(() => {
    if (!form) return [];
    const tiers = form.tiers
      .map((tier) => ({ hoursBefore: Number(tier.hoursBefore), percent: Number(tier.percent) }))
      .filter((tier) => Number.isFinite(tier.hoursBefore) && Number.isFinite(tier.percent))
      .sort((a, b) => b.hoursBefore - a.hoursBefore);
    const minimum = Number(form.minimumCharge) || 0;

    return tiers.map((tier, index) => {
      let charge = 0;
      if (tier.percent > 0) {
        charge = Math.min(EXAMPLE_FARE, Math.max(Math.ceil((EXAMPLE_FARE * tier.percent) / 100), minimum));
      }
      return { label: tierLabel(tiers, index), percent: tier.percent, charge };
    });
  }, [form]);

  const update = (patch) => {
    setMessage(null);
    setForm((previous) => ({ ...previous, ...patch }));
  };

  const updateTier = (index, field, value) =>
    update({
      tiers: form.tiers.map((tier, i) => (i === index ? { ...tier, [field]: value } : tier)),
    });

  const addTier = () => update({ tiers: [...form.tiers, { hoursBefore: "", percent: "" }] });
  const removeTier = (index) => update({ tiers: form.tiers.filter((_, i) => i !== index) });

  const save = async () => {
    setSaving(true);
    setMessage(null);
    try {
      const { policy, message: text } = await apiRequest("/api/admin/cancellation-policy", {
        method: "PUT",
        body: {
          enabled: form.enabled,
          freeWhilePending: form.freeWhilePending,
          minimumCharge: Number(form.minimumCharge || 0),
          tiers: form.tiers.map((tier) => ({
            hoursBefore: tier.hoursBefore === "" ? NaN : Number(tier.hoursBefore),
            percent: tier.percent === "" ? NaN : Number(tier.percent),
          })),
        },
      });
      setSaved(policy);
      setForm(toForm(policy));
      setMessage({ type: "success", text });
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="pricing-panel cancellation-panel">
      <div className="pricing-panel-header">
        <div>
          <h2>Cancellation Policy</h2>
          <p>
            Live: customers see this policy when booking and are charged by it when they cancel a
            confirmed ride.
          </p>
        </div>

        <div className={`peak-status ${form?.enabled ? "" : "is-off"}`}>
          <span></span>
          {form?.enabled ? "Charges on" : "Free cancellation"}
        </div>
      </div>

      {loading ? (
        <p className="cancellation-muted">Loading policy…</p>
      ) : !form ? (
        <p className="cancellation-message is-error">{message?.text || "Could not load the policy."}</p>
      ) : (
        <div className="cancellation-grid">
          <div>
            <div className="rule-row">
              <div className="rule-info">
                <div className="rule-title-with-icon">
                  <Ban size={15} />
                  <strong>Charge for cancellations</strong>
                </div>
                <span>Turn off to make every cancellation free.</span>
              </div>
              <button
                type="button"
                className={`toggle ${form.enabled ? "active" : ""}`}
                onClick={() => update({ enabled: !form.enabled })}
                aria-label="Toggle cancellation charges"
                aria-pressed={form.enabled}
              >
                <span></span>
              </button>
            </div>

            <div className="rule-row">
              <div className="rule-info">
                <strong>Free until confirmed</strong>
                <span>No charge while a ride is still awaiting confirmation.</span>
              </div>
              <button
                type="button"
                className={`toggle ${form.freeWhilePending ? "active" : ""}`}
                onClick={() => update({ freeWhilePending: !form.freeWhilePending })}
                aria-label="Toggle free cancellation for pending rides"
                aria-pressed={form.freeWhilePending}
              >
                <span></span>
              </button>
            </div>

            <div className="rule-row">
              <div className="rule-info">
                <strong>Minimum charge</strong>
                <span>Lowest amount charged when a tier's percentage applies.</span>
              </div>
              <div className="rule-input">
                <span>₹</span>
                <input
                  type="number"
                  min="0"
                  value={form.minimumCharge}
                  onChange={(e) => update({ minimumCharge: e.target.value })}
                  aria-label="Minimum cancellation charge"
                />
              </div>
            </div>

            <div className="cancellation-tiers">
              <div className="cancellation-tiers-head">
                <span>Cancelled at least</span>
                <span>Charge</span>
                <span />
              </div>

              {form.tiers.map((tier, index) => (
                <div className="cancellation-tier" key={index}>
                  <div className="rule-input">
                    <input
                      type="number"
                      min="0"
                      max="720"
                      step="0.5"
                      value={tier.hoursBefore}
                      onChange={(e) => updateTier(index, "hoursBefore", e.target.value)}
                      aria-label={`Tier ${index + 1} hours before pickup`}
                    />
                    <small>hrs before</small>
                  </div>
                  <div className="rule-input">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      value={tier.percent}
                      onChange={(e) => updateTier(index, "percent", e.target.value)}
                      aria-label={`Tier ${index + 1} charge percent`}
                    />
                    <small>% of fare</small>
                  </div>
                  <button
                    type="button"
                    className="cancellation-icon-btn"
                    onClick={() => removeTier(index)}
                    disabled={form.tiers.length <= 1}
                    aria-label={`Remove tier ${index + 1}`}
                    title="Remove tier"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              ))}

              {form.tiers.length < MAX_TIERS && (
                <button type="button" className="cancellation-add-btn" onClick={addTier}>
                  <Plus size={15} /> Add tier
                </button>
              )}
              <p className="cancellation-muted">
                One tier must start at 0 hours. After the pickup time, customers can't cancel
                online; you can still cancel from Bookings.
              </p>
            </div>
          </div>

          <div className="cancellation-preview">
            <strong>What customers pay</strong>
            <span>Example on a {formatCurrency(EXAMPLE_FARE)} confirmed ride</span>
            <ul>
              {form.freeWhilePending && (
                <li>
                  <span>Before the ride is confirmed</span>
                  <b>Free</b>
                </li>
              )}
              {preview.map((row) => (
                <li key={row.label}>
                  <span>{row.label}</span>
                  <b>
                    {!form.enabled || row.charge === 0
                      ? "Free"
                      : `${formatCurrency(row.charge)} (${row.percent}%)`}
                  </b>
                </li>
              ))}
            </ul>

            {message && (
              <p className={`cancellation-message is-${message.type}`} role="status">
                {message.text}
              </p>
            )}

            <div className="cancellation-actions">
              <button
                type="button"
                className="cancellation-reset-btn"
                onClick={() => {
                  setForm(toForm(saved));
                  setMessage(null);
                }}
                disabled={!dirty || saving}
              >
                <RotateCcw size={15} /> Reset
              </button>
              <button
                type="button"
                className="pricing-save-btn"
                onClick={save}
                disabled={!dirty || saving}
              >
                <Save size={15} /> {saving ? "Saving…" : "Save policy"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default CancellationPolicyPanel;
