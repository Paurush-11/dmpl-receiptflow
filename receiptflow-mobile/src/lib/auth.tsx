import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import * as api from "./api";
import { clearToken, loadToken, saveToken } from "./storage";
import type { User } from "./types";

interface AuthState {
  user: User | null;
  accounts: string[];
  showrooms: string[];
  branches: string[];
  departments: string[];
  loading: boolean;
  signIn: (username: string, password: string) => Promise<void>;
  signInDemo: (userId: number) => Promise<void>;
  signInWithCode: (input: {
    code: string;
    name: string;
    username: string;
    password: string;
  }) => Promise<void>;
  signOut: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [accounts, setAccounts] = useState<string[]>([]);
  const [showrooms, setShowrooms] = useState<string[]>([]);
  const [branches, setBranches] = useState<string[]>([]);
  const [departments, setDepartments] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  const applyCatalog = useCallback((data: api.Catalog) => {
    setAccounts(data.accounts);
    setShowrooms(data.showrooms);
    setBranches(data.branches);
    setDepartments(data.departments);
  }, []);

  useEffect(() => {
    (async () => {
      const token = await loadToken();
      if (token) {
        api.setAuthToken(token);
        try {
          const data = await api.me();
          setUser(data.user);
          applyCatalog(data);
        } catch {
          // Stale/invalid token — drop it.
          api.setAuthToken(null);
          await clearToken();
        }
      }
      setLoading(false);
    })();
  }, [applyCatalog]);

  const establish = useCallback(
    async (token: string, signedIn: User) => {
      api.setAuthToken(token);
      await saveToken(token);
      setUser(signedIn);
      try {
        applyCatalog(await api.me());
      } catch {
        // non-fatal; catalog loads lazily
      }
    },
    [applyCatalog]
  );

  const signIn = useCallback(
    async (username: string, password: string) => {
      const { token, user: signedIn } = await api.login(username, password);
      await establish(token, signedIn);
    },
    [establish]
  );

  const signInDemo = useCallback(
    async (userId: number) => {
      const { token, user: signedIn } = await api.demoLogin(userId);
      await establish(token, signedIn);
    },
    [establish]
  );

  const signInWithCode = useCallback(
    async (input: { code: string; name: string; username: string; password: string }) => {
      const { token, user: signedIn } = await api.enroll(input);
      await establish(token, signedIn);
    },
    [establish]
  );

  const signOut = useCallback(async () => {
    try {
      await api.logout();
    } catch {
      // best-effort; clear locally regardless
    }
    api.setAuthToken(null);
    await clearToken();
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await api.me();
      setUser(data.user);
      applyCatalog(data);
    } catch {
      // ignore
    }
  }, [applyCatalog]);

  return (
    <AuthContext.Provider
      value={{
        user,
        accounts,
        showrooms,
        branches,
        departments,
        loading,
        signIn,
        signInDemo,
        signInWithCode,
        signOut,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
