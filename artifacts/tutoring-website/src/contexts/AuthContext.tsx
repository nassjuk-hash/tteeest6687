import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";

interface StudentUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  avatarUrl: string | null;
  status: string;
  totalBookings: number;
  totalPaid: number;
  createdAt: string;
}

interface AuthContextType {
  student: StudentUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (student: StudentUser, token: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  student: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,
  login: () => {},
  logout: () => {},
});

const TOKEN_KEY = "student_token";
const STUDENT_KEY = "student_data";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [student, setStudent] = useState<StudentUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const queryClient = useQueryClient();

  useEffect(() => {
    const savedToken = localStorage.getItem(TOKEN_KEY);
    const savedStudent = localStorage.getItem(STUDENT_KEY);
    
    if (savedToken && savedStudent) {
      try {
        setToken(savedToken);
        setStudent(JSON.parse(savedStudent));
      } catch {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(STUDENT_KEY);
      }
    }
    
    setIsLoading(false);
  }, []);

  const login = useCallback((newStudent: StudentUser, newToken: string) => {
    localStorage.setItem(TOKEN_KEY, newToken);
    localStorage.setItem(STUDENT_KEY, JSON.stringify(newStudent));
    setStudent(newStudent);
    setToken(newToken);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(STUDENT_KEY);
    setStudent(null);
    setToken(null);
    queryClient.clear();
  }, [queryClient]);

  return (
    <AuthContext.Provider value={{
      student,
      token,
      isAuthenticated: !!student && !!token,
      isLoading,
      login,
      logout,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
