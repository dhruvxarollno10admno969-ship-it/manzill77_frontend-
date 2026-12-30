
import { useState } from "react";
import {
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Building2,
  ShieldCheck,
} from "lucide-react";

import { auth } from "../../../firebase";
import "./VendorLogin.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:6000"
).replace(/\/$/, "");

function VendorLogin() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGoogleLogin = async () => {
    if (loading) return;

    setError("");
    setLoading(true);

    try {
      const provider = new GoogleAuthProvider();

      provider.setCustomParameters({
        prompt: "select_account",
      });

      // Step 1: Google authentication
      const result = await signInWithPopup(auth, provider);

      // Step 2: Get Firebase ID token
      const idToken = await result.user.getIdToken();

      // Step 3: Ask backend to verify vendor access
      const response = await fetch(`${API_URL}/api/vendors/auth`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${idToken}`,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        await signOut(auth);

        if (response.status === 403) {
          throw new Error(
            data.message ||
              "Your account is not registered as an active MANZILL77 vendor."
          );
        }

        if (response.status === 401) {
          throw new Error(
            "Your Google session could not be verified. Please sign in again."
          );
        }

        throw new Error(
          data.message || "Vendor verification failed. Please try again."
        );
      }

      if (!data.success || !data.vendor) {
        await signOut(auth);
        throw new Error("Invalid vendor verification response.");
      }

      // Step 4: Vendor verified
      navigate("/vendor/dashboard", { replace: true });
    } catch (err) {
      console.error("Vendor Google login error:", err);

      if (err.code === "auth/popup-closed-by-user") {
        setError("Google sign-in was cancelled.");
      } else if (err.code === "auth/popup-blocked") {
        setError("Please allow popups and try again.");
      } else if (err.code === "auth/network-request-failed") {
        setError("Network error. Please check your internet connection.");
      } else {
        setError(
          err.message || "Unable to sign in. Please try again."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="vendor-login-page">
      <div className="vendor-login-card">
        <button
          type="button"
          className="vendor-login-back"
          onClick={() => navigate("/")}
        >
          <ArrowLeft size={17} />
          Back to website
        </button>

        <div className="vendor-login-brand">
          <div className="vendor-login-logo">
            <Building2 size={27} />
          </div>

          <span>MANZILL77</span>
          <small>VENDOR PORTAL</small>
        </div>

        <div className="vendor-login-heading">
          <h1>Welcome back</h1>
          <p>
            Sign in securely to manage your transport business.
          </p>
        </div>

        <button
          type="button"
          className="vendor-google-button"
          onClick={handleGoogleLogin}
          disabled={loading}
        >
          {loading ? (
            "Verifying vendor account..."
          ) : (
            <>
              <svg viewBox="0 0 48 48" aria-hidden="true">
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.9c-.58 2.96-2.26 5.48-4.75 7.18l7.27 5.64c4.25-3.93 6.56-9.72 6.56-17.29z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.54 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.12.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.98-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.9-5.81l-7.27-5.64c-2.02 1.35-4.6 2.15-8.63 2.15-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              Continue with Google
            </>
          )}
        </button>

        {error && (
          <div className="vendor-login-error" role="alert">
            {error}
          </div>
        )}

        <div className="vendor-login-security">
          <ShieldCheck size={17} />
          <span>Secure vendor access</span>
        </div>

        <p className="vendor-login-help">
          Vendor accounts are available by invitation only.
          Contact MANZILL77 administration if you need access.
        </p>
      </div>
    </div>
  );
}

export default VendorLogin;
