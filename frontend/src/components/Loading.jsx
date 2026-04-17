import { SyncLoader } from "react-spinners";

const Loading = () => {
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
      <SyncLoader size={70} />
    </div>
  );
};

export default Loading;
