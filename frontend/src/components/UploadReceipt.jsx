import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Alert from "./Alert";
import "../styles/uploadReceiptStyles.css";
import "../styles/commonStyles.css";

const UploadReceipt = () => {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [loading, setLoading] = useState(false);
  const [alerts, setAlerts] = useState([]);
  const { authorizedFunctions } = useAuth();
  const navigate = useNavigate();

  const showAlert = (message, type = "info") => {
    setAlerts((prev) => [...prev, { id: Date.now(), message, type }]);
  };

  const closeAlert = (id) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  // Create a preview URL when a file is selected
  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);

    // Clean up memory
    return () => URL.revokeObjectURL(objectUrl);
  }, [file]);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;

    setLoading(true);
    try {
      await authorizedFunctions.uploadReceipt(file);
      navigate("/dashboard");
    } catch (err) {
      switch (err.message) {
        case "NO_RECEIPT_FOUND":
          showAlert(
            "The ai could not find receipt data inside the picture you uploaded. Please enter a more clear picture of the receipt or upload another receipt.",
            "error",
          );
          break;
        case "RECEIPT_UNREADABLE":
          showAlert(
            "The ai could not read the picture. Please upload a more clear picture of the receipt and try again.",
            "error",
          );
          break;
        case "OTHER_AI_PROBLEM":
          showAlert(
            "There has been a problem with the ai. Please upload a clearer picture of the receipt or try again later.",
            "error",
          );
          break;
        default:
          showAlert(
            `An error has occured. Please try uploading the receipt later. Error code: ${err.message}`,
            "error",
          );
          break;
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="center-screen">
      <Alert alerts={alerts} onClose={closeAlert} />
      <div className="card upload-card">
        <header className="upload-header">
          <h2 className="title upload-title">Scan Receipt</h2>
          <p className="text-muted text-center">
            Upload a clear photo of your receipt for AI processing. The AI
            processing might take some time.{" "}
            <b>
              Remember: AI can make mistakes. If your information is inaccurate,
              upload a more clear picture of the receipt.
            </b>
          </p>
        </header>

        <form onSubmit={handleUpload} className="upload-form">
          <div className={`upload-zone ${previewUrl ? "has-preview" : ""}`}>
            <input
              type="file"
              accept="image/jpeg, image/png"
              className="file-input-hidden"
              onChange={(e) => setFile(e.target.files[0])}
              required
            />

            {previewUrl ? (
              <div className="preview-container">
                <img
                  src={previewUrl}
                  alt="Receipt preview"
                  className="image-preview"
                />
                <div className="preview-overlay">
                  <span>Change Image</span>
                </div>
              </div>
            ) : (
              <div className="upload-prompt">
                <div className="upload-icon">📸</div>
                <p className="prompt-text">Click or drag image here</p>
                <span className="file-support">Supports: JPEG, PNG, JPG</span>
              </div>
            )}
          </div>

          {file && (
            <div className="file-info-badge">
              <span className="file-icon">📄</span>
              <span className="file-name">{file.name}</span>
            </div>
          )}

          <div className="upload-footer">
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="btn btn-secondary btn-fluid"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !file}
              className="btn btn-primary btn-fluid"
            >
              {loading ? (
                <span className="loading-flex">
                  <span className="spinner"></span> Scanning...
                </span>
              ) : (
                "Upload & Process"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default UploadReceipt;
