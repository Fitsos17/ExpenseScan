import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { Link } from "react-router-dom";
import Alert from "./Alert";

import "../styles/commonStyles.css";
import "../styles/showAllReceiptsStyles.css";

const ShowAllReceipts = () => {
  const [receipts, setReceipts] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const { isAuthenticated, authorizedFunctions } = useAuth();

  const showAlert = (message, type = "info") => {
    setAlerts((prev) => [...prev, { id: Date.now(), message, type }]);
  };

  const closeAlert = (id) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadAllReceipts();
    }
  }, [isAuthenticated]);

  const loadAllReceipts = async () => {
    try {
      const data = await authorizedFunctions.getUserReceipts();
      if (Array.isArray(data.userReceipts)) {
        setReceipts(data.userReceipts);
      } else if (data.userReceipts) setReceipts([data.userReceipts]);
    } catch (err) {
      showAlert(
        `An error has occured on fetching all receipts. Please try using the dashboard later. Error code: ${String(err.message)}`,
        "error",
      );
    }
  };

  return (
    <div className="show-all-wrapper">
      <Alert alerts={alerts} onClose={closeAlert} />

      <div className="show-all-header">
        <Link to="/dashboard" className="link back-link">
          &larr; Back to Dashboard
        </Link>
        <h1 className="dashboard-title">All Receipts</h1>
        <p className="text-muted">A complete history of your scans.</p>
      </div>

      <div className="receipt-grid">
        {!receipts || receipts.length === 0 ? (
          <div className="empty-state">
            <p className="text-muted">No receipts found.</p>
          </div>
        ) : (
          receipts.map((r) => (
            <Link
              to={`/receipt/${btoa(r.metadata)}`}
              key={r.receiptId}
              className="receipt-item receipt-item-all"
            >
              <div className="receipt-meta">
                <span className="store-name">{r.merchant || "Merchant"}</span>
                <span className="receipt-date">
                  Uploaded at:{" "}
                  {r.datePosted
                    ? new Date(r.datePosted)?.toLocaleDateString("en-GB")
                    : "Unknown date"}
                </span>
              </div>
              <div className="receipt-price">
                <span>{Number(r.totalSpent || 0).toFixed(2)}€</span>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
};

export default ShowAllReceipts;
