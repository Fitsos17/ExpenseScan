import { useState } from "react";
import { useNavigate, Link, useParams } from "react-router-dom";
import { apiAuthenticationFunctions } from "../helpers/authServices";
import Alert from "./Alert";
import "../styles/confirmEmailStyles.css";
import "../styles/commonStyles.css";

const ConfirmEmail = () => {
  const [code, setCode] = useState("");
  const [alerts, setAlerts] = useState([]);
  const navigate = useNavigate();

  const { username } = useParams();

  const showAlert = (message, type = "info") => {
    setAlerts((prev) => [...prev, { id: Date.now(), message, type }]);
  };

  const closeAlert = (id) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await apiAuthenticationFunctions.confirmEmail({ username, code });
      (showAlert(
        "Confirmation successful! Signin to view your dashboard!",
        "info",
      ),
        setTimeout(() => {}, 1500));
      navigate("/signin");
    } catch (err) {
      switch (err.message) {
        case "INVALID_CODE":
          showAlert(
            "The code you entered is incorrect. Please enter the correct code you saw in your email.",
            "error",
          );
          break;
        case "EXPIRED_CODE":
          showAlert(
            "The code you entered has expired. Check your mail for the new verification code and try again.",
            "error",
          );
          break;
        case "USER_NOT_FOUND":
          showAlert(
            "The user you are trying to verify does not exist.",
            "error",
          );
          break;
        default:
          showAlert(
            `An error occured. Please try verifying your email later. Error code: ${err.message}`,
            "error",
          );
      }
    }
  };

  if (!username) {
    return (
      <div className="center-screen">
        <div className="card text-center">
          <p className="text-muted">Invalid request flow.</p>
          <Link to="/signup" className="link error-return">
            Go back to Sign Up
          </Link>
          <Link to="/signin" className="link error-return">
            Go back to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="center-screen">
      <Alert alerts={alerts} onClose={closeAlert} />
      <div className="card confirm-card">
        <h2 className="title confirm-title">Verify Your Email</h2>
        <p className="text-center text-muted confirm-subtitle">
          We sent a 6-digit code to your email <strong>{username}</strong>
        </p>

        <form onSubmit={handleSubmit} className="form-group">
          <input
            type="text"
            placeholder="000000"
            required
            className="input-field verification-input"
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            Verify Email
          </button>
        </form>
      </div>
    </div>
  );
};

export default ConfirmEmail;
