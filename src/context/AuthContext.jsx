import { createContext, useContext, useEffect, useState } from "react";
import { onIdTokenChanged } from "firebase/auth";
import { auth } from "../firebase";

const ADMIN_EMAIL = (import.meta.env.VITE_ADMIN_EMAIL || "")
  .trim()
  .toLowerCase();

const AuthContext = createContext({
  user: null,
  isAdmin: false,
  loading: true,
});

/**
 * One Firebase auth listener for the whole app. `isAdmin` is true for users
 * with the `admin` custom claim or the configured admin email; the backend
 * and Firestore rules enforce the same thing server-side.
 */
export function AuthProvider({ children }) {
  const [state, setState] = useState({ user: null, isAdmin: false, loading: true });

  useEffect(
    () =>
      onIdTokenChanged(auth, async (user) => {
        if (!user) {
          setState({ user: null, isAdmin: false, loading: false });
          return;
        }

        let isAdmin =
          Boolean(ADMIN_EMAIL) &&
          (user.email || "").trim().toLowerCase() === ADMIN_EMAIL;

        if (!isAdmin) {
          try {
            const token = await user.getIdTokenResult();
            isAdmin = token.claims.admin === true;
          } catch {
            isAdmin = false;
          }
        }

        setState({ user, isAdmin, loading: false });
      }),
    []
  );

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext);
