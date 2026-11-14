import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

import { api } from "../services/api";

export type User = {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string | null;
  isEmailVerified?: boolean;
  username?: string;
};

export type StoredAccount = {
  user: User;
  accessToken: string;
};

type LoginData = {
  email: string;
  password: string;
};

type RegisterData = {
  name: string;
  email: string;
  password: string;
};

export type AuthResponse = {
  success: boolean;
  message: string;
  data: {
    user: User;
    accessToken: string;
  };
};

export type AuthContextType = {
  user: User | null;
  token: string | null;
  loading: boolean;

  accounts: StoredAccount[];

  login: (data: LoginData) => Promise<AuthResponse>;
  register: (data: RegisterData) => Promise<AuthResponse>;
  logout: () => void;

  updateUser: (nextUser: User) => void;

  switchAccount: (accountId: string) => void;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ACCOUNTS_KEY = "pf_accounts";

const readAccounts = (): StoredAccount[] => {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);

    if (!raw) return [];

    const parsed = JSON.parse(raw);

    return Array.isArray(parsed) ? (parsed as StoredAccount[]) : [];
  } catch {
    return [];
  }
};

const writeAccounts = (list: StoredAccount[]) => {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(list));
};

const saveAccount = (
  list: StoredAccount[],
  account: StoredAccount,
): StoredAccount[] => {
  const next = [
    account,
    ...list.filter((item) => item.user.id !== account.user.id),
  ];

  writeAccounts(next);

  return next;
};

type AuthProviderProps = {
  children: ReactNode;
};

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [accounts, setAccounts] = useState<StoredAccount[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const storedToken = localStorage.getItem("accessToken");
    const storedUser = localStorage.getItem("user");

    let list = readAccounts();

    if (storedToken && storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser) as User;

        setToken(storedToken);
        setUser(parsedUser);

        list = saveAccount(list, {
          user: parsedUser,
          accessToken: storedToken,
        });
      } catch {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("user");
      }
    }

    setAccounts(list);
    setLoading(false);
  }, []);

  const persistSession = (loggedInUser: User, accessToken: string) => {
    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("user", JSON.stringify(loggedInUser));

    setToken(accessToken);
    setUser(loggedInUser);

    setAccounts((prev) =>
      saveAccount(prev, { user: loggedInUser, accessToken }),
    );
  };

  const updateUser = (nextUser: User) => {
    setUser(nextUser);
    localStorage.setItem("user", JSON.stringify(nextUser));

    setAccounts((prev) => {
      const next = prev.map((item) =>
        item.user.id === nextUser.id ? { ...item, user: nextUser } : item,
      );

      writeAccounts(next);

      return next;
    });
  };

  const login = async (data: LoginData) => {
    const response = await api<AuthResponse>("/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    });

    persistSession(response.data.user, response.data.accessToken);

    return response;
  };

  const register = async (data: RegisterData) => {
    const response = await api<AuthResponse>("/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });

    persistSession(response.data.user, response.data.accessToken);

    return response;
  };

  const logout = () => {
    const activeId = user?.id;

    localStorage.removeItem("accessToken");
    localStorage.removeItem("user");

    setToken(null);
    setUser(null);

    if (activeId) {
      setAccounts((prev) => {
        const next = prev.filter((item) => item.user.id !== activeId);

        writeAccounts(next);

        return next;
      });
    }
  };

  const switchAccount = (accountId: string) => {
    const found = accounts.find((item) => item.user.id === accountId);

    if (!found) return;

    localStorage.setItem("accessToken", found.accessToken);
    localStorage.setItem("user", JSON.stringify(found.user));

    setToken(found.accessToken);
    setUser(found.user);

    setAccounts((prev) => saveAccount(prev, found));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        accounts,
        login,
        register,
        logout,
        updateUser,
        switchAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used inside AuthProvider");
  }

  return context;
}
