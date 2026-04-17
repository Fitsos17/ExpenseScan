import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { lazy, Suspense } from "react";

const ErrorBoundary = lazy(() => import("./components/ErrorBoundary.jsx"));
const Loading = lazy(() => import("./components/Loading.jsx"));
const SignIn = lazy(() => import("./components/SignIn.jsx"));
const SignUp = lazy(() => import("./components/SignUp.jsx"));
const ConfirmEmail = lazy(() => import("./components/ConfirmEmail.jsx"));
const Dashboard = lazy(() => import("./components/Dashboard.jsx"));
const UploadReceipt = lazy(() => import("./components/UploadReceipt.jsx"));
const SingleReceipt = lazy(() => import("./components/SingleReceipt.jsx"));
const ShowAllReceipts = lazy(() => import("./components/ShowAllReceipts.jsx"));

// A simple wrapper to protect private routes
const PrivateRoute = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? children : <Navigate to="/signin" replace />;
};

const AppRoutes = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/signin/" element={<SignIn />} />
      <Route path="/signup" element={<SignUp />} />
      <Route path="/confirm/:username" element={<ConfirmEmail />} />

      {/* Protected Routes */}
      <Route
        path="/receipt/:receiptMetadata"
        element={
          <PrivateRoute>
            <SingleReceipt />
          </PrivateRoute>
        }
      />
      <Route
        path="/dashboard"
        element={
          <PrivateRoute>
            <Dashboard />
          </PrivateRoute>
        }
      />
      <Route
        path="/upload"
        element={
          <PrivateRoute>
            <UploadReceipt />
          </PrivateRoute>
        }
      />
      <Route
        path="/all-receipts"
        element={
          <PrivateRoute>
            <ShowAllReceipts />
          </PrivateRoute>
        }
      />

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
};

export default function App() {
  return (
    <Suspense fallback={<Loading />}>
      <AuthProvider>
        <Router>
          <AppRoutes />
        </Router>
      </AuthProvider>
    </Suspense>
  );
}
