import express from "express";
// import config file so it can auto configure immediately
import "dotenv/config.js";
import cors from "cors";
import expensesRoute from "./routes/expensesRoute.js";
import authRoute from "./routes/authRoute.js";

const app = express();

// for accepting requests with json body
app.use(express.json());

app.use(cors({ origin: process.env.FRONTEND_URL }));

app.use("/expenses", expensesRoute);

app.use("/auth", authRoute);

app.listen(process.env.PORT, () => {
  console.log(`Listening on ${process.env.PORT}`);
});
