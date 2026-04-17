const ErrorBoundary = () => {
  return (
    <div
      style={{
        height: "100vh",
        width: "100vw",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
      }}
    >
      <h3>
        An error has occured. We are trying our best to fix this.
        <div>Thank you for your patience</div>
      </h3>
    </div>
  );
};

export default ErrorBoundary;
