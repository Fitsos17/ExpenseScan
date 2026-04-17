import {
  createContext,
  useState,
  useContext,
  useMemo,
  useCallback,
} from "react";
import { request } from "../helpers/request";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(
    localStorage.getItem("expense_token") || null,
  );

  const login = (newToken) => {
    localStorage.setItem("expense_token", newToken);
    setToken(newToken);
  };

  const logout = () => {
    localStorage.removeItem("expense_token");
    setToken(null);
  };

  const authFetch = useCallback(
    async (route, options = {}) => {
      try {
        const response = await request(route, options, token);
        return response;
      } catch (error) {
        if (error.message === "WRONG_TOKEN") {
          // request returned 401, we logout user.
          logout();
          return;
        }
        throw error;
      }
    },
    [token],
  );

  const authorizedFunctions = useMemo(
    () => ({
      uploadReceipt: (formData) =>
        authFetch("/expenses/uploadReceipt", {
          method: "POST",
          body: formData,
        }),
      getUserReceipts: (limit = undefined) =>
        authFetch("/expenses/getUserReceipts", {
          method: "GET",
          queryParams: { limit: limit },
        }),
      getProfileData: () =>
        authFetch("/expenses/getProfileData", { method: "GET" }),
      getSingleReceipt: (receiptMetadata) =>
        authFetch(`/expenses/getSingleReceipt/${receiptMetadata}`, {
          method: "GET",
        }),
      deleteReceipt: (receiptMetadata) =>
        authFetch(`/expenses/deleteReceipt/${receiptMetadata}`, {
          method: "POST",
        }),
    }),
    [token],
  );

  return (
    <AuthContext.Provider
      value={{
        token,
        login,
        logout,
        isAuthenticated: !!token,
        authorizedFunctions,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
