import "../styles/alertStyles.css";

const Alert = ({ alerts, onClose }) => {
  if (alerts.length === 0) return null;

  return (
    <div className="alert-container">
      {alerts.map((alert) => (
        <div key={alert.id} className={`alert alert-${alert.type}`}>
          <span className="alert-icon">
            <img src="/info-icon.svg" alt="info" width="16" height="16" />
          </span>
          <span className="alert-message">{alert.message}</span>
          <button className="alert-close" onClick={() => onClose(alert.id)}>
            <img src="/close-icon.svg" alt="close" width="16" height="16" />
          </button>
        </div>
      ))}
    </div>
  );
};

export default Alert;
