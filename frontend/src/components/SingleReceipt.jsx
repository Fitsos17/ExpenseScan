import { useEffect, useState } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import "../styles/singleReceiptStyles.css";
import "../styles/commonStyles.css";
import { useAuth } from "../context/AuthContext";
import Alert from "./Alert";
import Loading from "./Loading";

const SingleReceipt = () => {
  const { receiptMetadata } = useParams();
  const navigate = useNavigate();
  const [receipt, setReceipt] = useState(null);
  const [showItems, setShowItems] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const [isDeleting, setIsDeleting] = useState(false);
  const { authorizedFunctions } = useAuth();

  const showAlert = (message, type = "info") => {
    setAlerts((prev) => [...prev, { id: Date.now(), message, type }]);
  };

  const closeAlert = (id) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  const handleDeleteReceipt = async () => {
    if (!window.confirm("Are you sure you want to delete this receipt?")) {
      return;
    }

    setIsDeleting(true);
    try {
      await authorizedFunctions.deleteReceipt(receiptMetadata);
      showAlert("Receipt deleted successfully", "success");
      setTimeout(() => navigate("/dashboard"), 1500);
    } catch (err) {
      showAlert(
        `Failed to delete receipt. Please try again later. Error code: ${String(err.message)}`,
        "error",
      );
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    const fetchReceipt = async () => {
      try {
        const data =
          await authorizedFunctions.getSingleReceipt(receiptMetadata);
        setReceipt(data.receipt);
      } catch (err) {
        showAlert(
          `Failed to fetch this receipt. Please try again later. Error code: ${err.message}`,
          "error",
        );
      }
    };
    fetchReceipt();
  }, [receiptMetadata]);

  if (!receipt) {
    return (
      <div className="dash-wrapper center-screen">
        <p className="loading-text">Fetching details...</p>
        <Loading />
      </div>
    );
  }

  return (
    <div className="dash-wrapper">
      <Alert alerts={alerts} onClose={closeAlert} />
      <div className="receipt-detail-container">
        <Link to="/dashboard" className="link back-link">
          &larr; Back to Dashboard
        </Link>

        <div className="card detail-card">
          <header className="detail-header">
            <div className="header-top">
              <div className="header-main">
                <h1 className="detail-title">
                  {receipt.merchant || "Merchant"}
                </h1>
              </div>
              <button
                className="btn btn-danger btn-header"
                onClick={handleDeleteReceipt}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Delete Receipt"}
              </button>
            </div>
            <div className="header-secondary">
              <p className="text-muted">
                Transaction Date:{" "}
                {new Date(receipt.dateCompleted).toLocaleDateString("en-GB")}
              </p>
              <p className="text-muted">
                Category: {receipt.category.split("_").join(" ")}
              </p>
              <p className="text-muted payment-tag">
                Payment method:{" "}
                {receipt.paymentMethod === "not_defined"
                  ? "Payment method not recognized"
                  : receipt.paymentMethod}
              </p>
            </div>
          </header>

          <div className="detail-summary-box">
            <div className="summary-item">
              <span className="summary-label">Total Spent</span>
              <span className="summary-value">
                {receipt.totalSpent} {receipt.currency}
              </span>
            </div>
          </div>

          <section className="items-section">
            <button
              className="items-toggle-btn"
              onClick={() => setShowItems(!showItems)}
            >
              <span>{showItems ? "Hide" : "View"} Item Breakdown</span>
              <span className={`arrow ${showItems ? "up" : ""}`}>▾</span>
            </button>

            {showItems && (
              <div className="items-list">
                {receipt.items?.map((item, index) => (
                  <div key={index} className="item-row">
                    <div className="item-info">
                      <p className="item-name">
                        <span className="qty">{item.quantity}x</span>{" "}
                        {item.name}
                      </p>
                      <div className="tag-group">
                        <span className="item-tag type">{item.type}</span>
                      </div>
                    </div>
                    <span className="item-price">
                      {item.price} {receipt.currency}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <footer className="detail-footer">
            <p className="text-muted">
              Record created on:{" "}
              {new Date(receipt.datePosted).toLocaleDateString("en-GB")}
            </p>
          </footer>
        </div>
      </div>
    </div>
  );
};

export default SingleReceipt;
