import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { apiAuthenticationFunctions } from "../helpers/authServices";
import Alert from "./Alert";
import "../styles/signupStyles.css";
import "../styles/commonStyles.css";

const SignUp = () => {
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [alerts, setAlerts] = useState([]);
  const navigate = useNavigate();

  const showAlert = (message, type = "info") => {
    setAlerts((prev) => [...prev, { id: Date.now(), message, type }]);
  };

  const closeAlert = (id) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await apiAuthenticationFunctions.signup({ email, username, password });
      // go to confirm user email page
      navigate(`/confirm/${username}`);
    } catch (err) {
      switch (err.message) {
        case "USERNAME_EXISTS":
          showAlert("Username already exists. Pick another one.", "error");
          break;
        case "WEAK_PASSWORD":
          showAlert(
            `Please enter a password that is following this policy:
        - Minimum length: 8 characters
        - At least 1 digit
        - At least 1 symbol
        - At least 1 uppercase`,
            "error",
          );
          break;
        default:
          showAlert(
            `An error has occured. Please try signing up later. Error code: ${err.message}`,
            "error",
          );
          break;
      }
    }
  };

  return (
    <div className="center-screen">
      <Alert alerts={alerts} onClose={closeAlert} />
      <div className="card signup-card">
        <h2 className="title">Register to ExpenseScan</h2>
        <form onSubmit={handleSubmit} className="form-group">
          <input
            type="email"
            placeholder="Email Address"
            required
            className="input-field"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <input
            type="text"
            placeholder="Username"
            required
            className="input-field"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
          />
          <input
            type="password"
            placeholder="Create Password"
            required
            className="input-field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            Join ExpenseScan
          </button>
        </form>

        <footer className="auth-footer">
          <p className="text-muted text-center">
            Already have an account?{" "}
            <Link to="/signin" className="link">
              Sign In
            </Link>
          </p>
        </footer>
      </div>
    </div>
  );
};

export default SignUp;
