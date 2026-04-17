import { useState, useEffect, useMemo } from "react";
import { useAuth } from "../context/AuthContext";
import Alert from "./Alert";
import { Link } from "react-router-dom";

import "../styles/commonStyles.css";
import "../styles/dashboardStyles.css";

const Dashboard = () => {
  const [profileData, setProfileData] = useState({
    totalVolume: 0,
    receiptCount: 0,
    categories: {},
    aiInsights: "",
  });
  const [receipts, setReceipts] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const { logout, isAuthenticated, authorizedFunctions } = useAuth();

  const showAlert = (message, type = "info") => {
    setAlerts((prev) => [...prev, { id: Date.now(), message, type }]);
  };

  const closeAlert = (id) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadProfileData();
      loadReceipts();
    }
  }, [isAuthenticated]);

  const loadProfileData = async () => {
    try {
      const profile = await authorizedFunctions.getProfileData();

      setProfileData({
        totalVolume: Number(profile.totalVolume || 0),
        aiInsights: profile.aiInsight || "",
        receiptCount: Number(profile.receiptCount || 0),
        categories: profile.categories || {},
      });
    } catch (err) {
      showAlert(
        `An error has occured on fetching profile data. Please try using the dashboard later. Error code: ${String(err.message)}`,
        "error",
      );
    }
  };

  const loadReceipts = async () => {
    try {
      const data = await authorizedFunctions.getUserReceipts(3);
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

  const { totalVolume, categoryTotals, categoryColors } = useMemo(() => {
    const totals = Object.entries(profileData.categories || {})
      .filter(([cat, amount]) => amount > 0)
      .sort((a, b) => b[1] - a[1]);

    const colors = [
      "#FF6384",
      "#36A2EB",
      "#FFCE56",
      "#4BC0C0",
      "#9966FF",
      "#FF9F40",
    ];

    return {
      totalVolume: Number(profileData.totalVolume || 0),
      categoryTotals: totals,
      categoryColors: totals.map((_, index) => colors[index % colors.length]),
    };
  }, [profileData]);

  return (
    <div className="dash-wrapper dashboard-main">
      <Alert alerts={alerts} onClose={closeAlert} />
      <header className="dashboard-header">
        <div className="title-area">
          <h1 className="dashboard-title">My Expenses</h1>
          <p className="text-muted">Overview of your recent activity</p>
        </div>
        <div className="flex-gap header-actions">
          <Link to="/upload" className="btn btn-primary btn-auto">
            + New Scan
          </Link>
          <button onClick={logout} className="logout-button">
            Log out
          </button>
        </div>
      </header>

      {/* Tier 1: Total Volume */}
      <section className="stats-row">
        <div className="card stat-card">
          <span className="stat-label">Total Volume</span>
          <h2 className="stat-value">{profileData.totalVolume.toFixed(2)}€</h2>
        </div>
        <div className="card stat-card">
          <span className="stat-label">Processed receipts</span>
          <h2 className="stat-value">{profileData.receiptCount}</h2>
        </div>
      </section>

      {/* Tier 2: The Smart Insights (60/40 Split) */}
      <section className="insights-row">
        <div className="card insights-card">
          <h3 className="section-label">Spending Breakdown</h3>
          <div className="category-list">
            {categoryTotals.length === 0 ? (
              <p className="text-muted small-text">
                No category data available yet.
              </p>
            ) : (
              <>
                <div className="category-legend">
                  {categoryTotals.map(([cat, amount], index) => {
                    const percentage =
                      totalVolume > 0 ? (amount / totalVolume) * 100 : 0;
                    return (
                      <div key={cat} className="legend-item">
                        <span
                          className="legend-color"
                          style={{ backgroundColor: categoryColors[index] }}
                        ></span>
                        <span className="legend-name">
                          {cat.split("_").join(" ")}
                        </span>
                        <span className="legend-amount">
                          {amount.toFixed(2)}€ ({percentage.toFixed(1)}%)
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="category-bar">
                  {categoryTotals.map(([cat, amount], index) => {
                    const percentage =
                      totalVolume > 0 ? (amount / totalVolume) * 100 : 0;
                    return (
                      <div
                        key={cat}
                        className="bar-segment"
                        style={{
                          width: `${percentage}%`,
                          backgroundColor: categoryColors[index],
                        }}
                        title={`${cat.split("_").join(" ")}: ${amount.toFixed(2)}€ (${percentage.toFixed(1)}%)`}
                      ></div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="card ai-card">
          <div className="ai-header">
            <span className="ai-icon">✨</span>
            <h3 className="section-label no-margin">AI Summary</h3>
          </div>
          <div className="ai-content">
            {profileData.aiInsights ? (
              <p className="ai-text">{profileData.aiInsights}</p>
            ) : (
              <p className="shimmer-text">
                Upload a new receipt to generate an ai insight.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Tier 3: Recent Receipts */}
      <div className="receipt-section">
        <div
          className="receipt-section-header"
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <h3 className="section-label">Recently posted receipts</h3>

          <Link
            to="/all-receipts"
            className="btn-text-link"
            style={{
              fontWeight: "bold",
              color: "#36A2EB",
              textDecoration: "none",
            }}
          >
            Show All Receipts
          </Link>
        </div>

        <div className="receipt-grid">
          {!receipts || receipts.length === 0 ? (
            <div className="empty-state">
              <p className="text-muted">No receipts scanned yet.</p>
            </div>
          ) : (
            receipts.map((r) => (
              <Link
                to={`/receipt/${btoa(r.metadata)}`}
                key={r.receiptId}
                className="receipt-item"
              >
                <div className="receipt-meta">
                  <span className="store-name">{r.merchant || "Merchant"}</span>
                  <span className="receipt-date">
                    Uploaded at:{" "}
                    {r.datePosted
                      ? new Date(r.datePosted).toLocaleDateString("en-GB")
                      : "Unknown date"}
                  </span>
                </div>
                <div className="receipt-price">
                  <span>{r.totalSpent}€</span>
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
