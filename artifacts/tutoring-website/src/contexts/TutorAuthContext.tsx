import { createContext, useContext, useState, useEffect, useCallback } from "react";

interface TutorUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  bio: string | null;
  rating: number;
  totalBookings: number;
  hourlyRate: number;
  status: string;
  avatarUrl: string | null;
  qualifications: string | null;
  experience: number | null;
  availableOnline: boolean;
  availableInPerson: boolean;
  commissionRate: number;
}

interface TutorAuthContextType {
  tutor: TutorUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (tutor: TutorUser, token: string) => void;
  logout: () => void;
}

const TutorAuthContext = createContext<TutorAuthContextType>({
  tutor: null, token: null, isAuthenticated: false, isLoading: true,
  login: () => {}, logout: () => {},
});

const TOKEN_KEY = "tutor_token";
const TUTOR_KEY = "tutor_data";

export function TutorAuthProvider({ children }: { children: React.ReactNode }) {
  const [tutor, setTutor] = useState<TutorUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedToken = localStorage.getItem(TOKEN_KEY);
    const savedTutor = localStorage.getItem(TUTOR_KEY);
    if (savedToken && savedTutor) {
      try {
        setToken(savedToken);
        setTutor(JSON.parse(savedTutor));
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(TUTOR_KEY);
      }
    }
    setIsLoading(false);
  }, []);

  const login = useCallback((newTutor: TutorUser, newToken: string) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    localStorage.setItem(TUTOR_KEY, JSON.stringify(newTutor));
    setTutor(newTutor);
    setToken(newToken);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(TUTOR_KEY);
    setTutor(null);
    setToken(null);
  }, []);

  return (
    <TutorAuthContext.Provider value={{ tutor, token, isAuthenticated: !!tutor && !!token, isLoading, login, logout }}>
      {children}
    </TutorAuthContext.Provider>
  );
}

export function useTutorAuth() {
  return useContext(TutorAuthContext);
}
