import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { apiAuthenticationFunctions } from "../helpers/authServices";
import { useAuth } from "../context/AuthContext";
import Alert from "./Alert";
import "../styles/signinStyles.css";
import "../styles/commonStyles.css";

const SignIn = () => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [alerts, setAlerts] = useState([]);
  const { login } = useAuth();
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
      const signinResponse = await apiAuthenticationFunctions.signin({
        username,
        password,
      });
      login(signinResponse.idToken);
      navigate("/dashboard");
    } catch (err) {
      switch (err.message) {
        case "INCORRECT_CREDENTIALS":
          showAlert("Incorrect credentials. Please try again", "error");
          break;
        case "EMAIL_NOT_VERIFIED":
          showAlert(
            "Email not verified. Check your email inbox for instructions to verify your email and try again.",
            "error",
          );
          break;
        default:
          showAlert(
            `A problem has occured. Please try signing again later. Error code: ${String(err.message)}`,
            "error",
          );
          break;
      }
    }
  };

  return (
    <div className="center-screen">
      <Alert alerts={alerts} onClose={closeAlert} />
      <div className="card signin-card">
        <h2 className="title">Sign In</h2>
        <form onSubmit={handleSubmit} className="form-group">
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
            placeholder="Password"
            required
            className="input-field"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          <button type="submit" className="btn btn-primary">
            Enter App
          </button>
        </form>

        <footer className="auth-footer">
          <p className="text-muted text-center">
            Don't have an account?{" "}
            <Link to="/signup" className="link">
              Sign up
            </Link>
          </p>
        </footer>
      </div>
    </div>
  );
};

export default SignIn;
