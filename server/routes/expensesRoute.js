import { raw, Router } from "express";
import { v4 as uuidv4 } from "uuid";
import {
  convertReceiptToJSON,
  getAiInsights,
} from "../helpers/invokeGemini.js";
import {
  sendQueryCommand,
  sendTransactWriteCommand,
} from "../helpers/ddbHelpers.js";
import { checkAuthToken } from "../middlewares/authMiddleware.js";

const expensesRoute = Router();
expensesRoute.use(checkAuthToken);

// let express raw binary data (jpeg/png)
const rawParser = raw({ type: ["image/jpeg", "image/png"], limit: "10mb" });

expensesRoute.post("/uploadReceipt", rawParser, async (req, res) => {
  try {
    // 1. Get image and extract all of the receipt information
    const imageBuffer = req.body; // buffer

    if (!imageBuffer || imageBuffer.length == 0) {
      return res.status(400).json({
        errorCode: "NO_IMAGE_GIVEN",
        errorMessage: "No image given!",
      });
    }

    const picFormat = req.headers["content-type"] || "image/jpeg";

    const receipt = await convertReceiptToJSON(picFormat, imageBuffer);
    if ("errorCode" in receipt) {
      if (receipt.errorCode === "NO_RECEIPT_FOUND")
        // the user did not upload a receipt.
        return res.status(404).json({
          errorCode: "NO_RECEIPT_FOUND",
        });
      else if (receipt.errorCode === "RECEIPT_UNREADABLE") {
        // the user uploaded a blurry picture, so we make him reupload it.
        return res.status(404).json({
          errorCode: "RECEIPT_UNREADABLE",
        });
      } else {
        console.error(`Problem with the AI. Ai returned: ${receipt}`);
        return res.status(404).json({
          errorCode: "OTHER_AI_PROBLEM",
        });
      }
    }

    // store datePosted as ISO string for easier querying (if query by date),
    // store userSub (PK) and receiptId (SK)
    const datePosted = new Date().toISOString();
    receipt.datePosted = datePosted;
    receipt.userSub = req.sub;
    const receiptId = uuidv4();
    receipt.receiptId = receiptId;
    receipt.metadata = `RECEIPT#${datePosted}#${receiptId}`;

    // 2. generate ai insight
    let currentProfile = { categories: {} }; // fallback

    try {
      const profileData = await sendQueryCommand({
        tableName: process.env.DYNAMODB_RECEIPTS_TABLE_NAME,
        conditionExpression: "userSub = :sub AND metadata = :metadata",
        expressionAttributeValues: { ":sub": req.sub, ":metadata": "PROFILE" },
      });
      if (profileData && profileData.length > 0)
        currentProfile = profileData[0];
    } catch (error) {
      console.warn(
        "Could not fetch current profile. Proceeding with default one.",
      );
    }

    const aiInsight = await getAiInsights(receipt, currentProfile);

    // 3. Upload JSON receipt in dynamodb and update the amount of each category in PROFILE
    await sendTransactWriteCommand([
      {
        Put: {
          Item: receipt,
          TableName: process.env.DYNAMODB_RECEIPTS_TABLE_NAME,
        },
      },
      {
        Update: {
          TableName: process.env.DYNAMODB_RECEIPTS_TABLE_NAME,
          Key: {
            userSub: req.sub,
            metadata: "PROFILE",
          },
          UpdateExpression: `
                          SET totalVolume = if_not_exists(totalVolume, :zero) + :val,
                          categories.#catName = if_not_exists(categories.#catName, :zero) + :val,
                          receiptCount = if_not_exists(receiptCount, :zero) + :inc,
                          aiInsight = :aiInsight
                          `,
          ExpressionAttributeNames: {
            "#catName": (receipt.category || "Other").trim(),
          },
          ExpressionAttributeValues: {
            ":val": Number(receipt.totalSpent) || 0,
            ":zero": 0,
            ":inc": 1,
            ":aiInsight": aiInsight || "Receipt processed successfully",
          },
        },
      },
    ]);

    return res.status(200).json({
      body: "Image gotten successfully",
      modelResponse: receipt,
    });
  } catch (error) {
    console.error(`Error occured in creating receipt: ${error.message}`);
    return res.status(500).json({
      errorCode: "INTERNAL_SERVER_ERROR",
    });
  }
});

expensesRoute.post(
  "/deleteReceipt/:receiptMetadataBuffer",
  async (req, res) => {
    try {
      if (!req.params.receiptMetadataBuffer) {
        return res.status(400).json({
          errorCode: "MISSING_RECEIPT_ID",
          errorMessage: "Missing receiptMetadata in path parameters.",
        });
      }

      const receiptMetadata = Buffer.from(
        req.params.receiptMetadataBuffer,
        "base64",
      ).toString("utf-8");

      // 1. fetch the receipt to get its price and category
      const item = await sendQueryCommand({
        tableName: process.env.DYNAMODB_RECEIPTS_TABLE_NAME,
        conditionExpression: "userSub = :sub AND metadata = :receiptMetadata",
        expressionAttributeValues: {
          ":sub": req.sub,
          ":receiptMetadata": receiptMetadata,
        },
      });

      // 2. update profile stats and delete the receipt
      await sendTransactWriteCommand([
        {
          Delete: {
            TableName: process.env.DYNAMODB_RECEIPTS_TABLE_NAME,
            Key: {
              userSub: req.sub,
              metadata: receiptMetadata,
            },
          },
        },
        {
          Update: {
            TableName: process.env.DYNAMODB_RECEIPTS_TABLE_NAME,
            Key: {
              userSub: req.sub,
              metadata: "PROFILE",
            },
            UpdateExpression: `
        SET totalVolume = totalVolume - :val,
            categories.#catName = categories.#catName - :val,
            receiptCount = receiptCount - :inc,
            aiInsight = :aiInsight`,
            ExpressionAttributeNames: {
              "#catName": (item.category || "Other").trim(),
            },
            ExpressionAttributeValues: {
              ":val": Number(item.totalSpent) || 0,
              ":inc": 1,
              ":aiInsight":
                "Last receipt deleted. Upload a new receipt to restart your AI financial breakdown.",
            },
          },
        },
      ]);

      return res.status(200).json({ body: "Delete successful" });
    } catch (error) {
      console.error(`Error occured in deleting receipt: ${error.message}`);
      return res.status(500).json({
        errorCode: "INTERNAL_SERVER_ERROR",
      });
    }
  },
);

expensesRoute.get("/getUserReceipts", async (req, res) => {
  try {
    const input = {
      tableName: process.env.DYNAMODB_RECEIPTS_TABLE_NAME,
      conditionExpression:
        "userSub = :sub AND begins_with(metadata, :receipt_prefix)",
      expressionAttributeValues: {
        ":sub": req.sub,
        ":receipt_prefix": "RECEIPT#", // don't get the "PROFILE" prefix, because it gets account information
      },
      scanIndexForward: false, // get latest receipts (sort)
      projectionExpression:
        "merchant, totalSpent, datePosted, receiptId, metadata",
    };

    if (req.query && req.query.limit !== "undefined") {
      input.limit = parseInt(req.query.limit);
    }

    const items = await sendQueryCommand(input);

    return res.status(200).json({
      userReceipts: items,
    });
  } catch (error) {
    console.error(
      `Error occured in getting all receipts from user: ${error.message}`,
    );
    return res.status(500).json({ errorCode: "INTERNAL_SERVER_ERROR" });
  }
});

expensesRoute.get("/getProfileData", async (req, res) => {
  try {
    const profile = await sendQueryCommand({
      tableName: process.env.DYNAMODB_RECEIPTS_TABLE_NAME,
      conditionExpression: "userSub = :sub AND metadata = :profile",
      expressionAttributeValues: {
        ":sub": req.sub,
        ":profile": "PROFILE",
      },
    });

    return res.status(200).json(profile || {});
  } catch (error) {
    console.error(`Error occured in getting profile data: ${error.message}`);
    return res.status(500).json({ errorCode: "INTERNAL_SERVER_ERROR" });
  }
});

expensesRoute.get(
  "/getSingleReceipt/:receiptMetadataBuffer",
  async (req, res) => {
    try {
      if (!req.params.receiptMetadataBuffer) {
        return res.status(400).json({
          errorCode: "MISSING_RECEIPT_ID",
          errorMessage: "Missing receiptMetadata in path parameters.",
        });
      }
      const receiptMetadata = Buffer.from(
        req.params.receiptMetadataBuffer,
        "base64",
      ).toString("utf-8");

      const item = await sendQueryCommand({
        tableName: process.env.DYNAMODB_RECEIPTS_TABLE_NAME,
        conditionExpression: "userSub = :sub AND metadata = :receiptMetadata",
        expressionAttributeValues: {
          ":sub": req.sub,
          ":receiptMetadata": receiptMetadata,
        },
      });
      return res.status(200).json({
        receipt: item,
      });
    } catch (error) {
      console.error(
        `Error occured in getting receipt from user: ${error.message}`,
      );
      return res.status(500).json({ errorCode: "INTERNAL_SERVER_ERROR" });
    }
  },
);

export default expensesRoute;
