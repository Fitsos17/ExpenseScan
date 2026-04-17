import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const invokeModel = async (contents, config) => {
  try {
    const timeStampStart = Date.now();

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL,
      config: config,
      contents: contents,
    });

    const timeStampEnd = Date.now();
    const elapsedTime = (timeStampEnd - timeStampStart) / 1000;
    console.log(
      `Elapsed time (invoking model): ${Number.parseFloat(elapsedTime).toFixed(2)} seconds`,
    );

    const parsedAIResponse = response.text;
    return parsedAIResponse;
  } catch (error) {
    console.error(
      `An error occured when invoking gemini AI model: ${error.message}`,
    );
    throw error;
  }
};

const convertReceiptToJSON = async (picFormat, imageBuffer) => {
  try {
    const contents = [
      {
        role: "user",
        parts: [
          {
            inlineData: {
              mimeType: picFormat,
              data: imageBuffer.toString("base64"),
            },
          },
          {
            text: `Extract all purchase information from this receipt image. Translate any non-English text to English.
                  CATEGORIZATION RULES:
                  - Assign each item to one of these categories: "Food_And_Dining", "Groceries", "Transport", "Entertainment", "Health_And_Pharmacy", "Shopping", "Utilities", "Subscriptions", "Other"
                  - Classify each item as either "one-time" or "subscription" for the "type" field

                  ERROR HANDLING:
                  - If the image is not a receipt or no purchase data is found: { "errorCode": "NO_RECEIPT_FOUND" }
                  - If the receipt is unreadable or too blurry: { "errorCode": "RECEIPT_UNREADABLE" }
                  - If any other problem occurs: {"errorCode": "AI_PROBLEM", "errorMessage": {inform the user about the other problem that occured}}

                  VALID RESPONSE SCHEMA:
                  {
                    "merchant": "string",
                    "dateCompleted": "string (MUST be strict ISO 8601 format YYYY-MM-DD, zero-padded)",
                    "currency": "string (ISO 4217, e.g. USD, EUR, GBP)",
                    "totalSpent": number,
                    "paymentMethod": "card" || "cash" || "not_defined",
                    "category": "string (one of the categories said above)",
                    "items": [
                      {
                        "name": "string",
                        "price": number,
                        "quantity": number,
                        "type": "one-time" | "subscription"
                      }
                    ]
                  }

                  RETURN ONLY JSON. NO MARKDOWN.
                  `,
          },
        ],
      },
    ];

    const config = {
      responseMimeType: "application/json",
      temperature: 0,
      thinkingConfig: { thinkingLevel: "LOW" },
      mediaResolution: "MEDIA_RESOLUTION_HIGH",
    };

    const response = await invokeModel(contents, config);

    return JSON.parse(response);
  } catch (error) {
    throw error;
  }
};

const getAiInsights = async (receipt, currentProfile) => {
  try {
    const spent = Number(receipt.totalSpent) || 0;
    const oldTotal = currentProfile.categories?.[receipt.category]
      ? Number(currentProfile.categories)
      : 0;

    const contents = {
      role: "user",
      parts: [
        {
          text: `You are a clever, encouraging personal finance assistant built into a receipt tracking app.
                Your job is to provide punchy sentences of insight when a user logs a new expense.
                
                RULES:
                1. STRICTLY MAXIMUM THREE SENTENCES.
                2. Be conversational and human—avoid sounding robotic or overly formal.
                3. Use the specific numbers and categories provided.
                4. If the amount is small, be casual. If the amount is large, be observant but not judgmental.
                5. Do not give generic advice like "save money." Comment directly on the current transaction in relation to their totals.
                
                The user logged the following receipt:
                MERCHANT: ${receipt.merchant || "a store"}
                AMOUNT SPENT: $${spent}
                CATEGORY: ${receipt.category || "Uncategorized"}
                
                CONTEXT:
                Before this purchase, their total spending in "${receipt.category}" was $${oldTotal}.
                With this purchase, their new total for "${receipt.category}" is $${oldTotal + spent}.

                Generate the 3-sentence insight now:
                `,
        },
      ],
    };

    const config = {
      responseMimeType: "text/plain",
      temperature: 1,
      thinkingConfig: { thinkingLevel: "MINIMAL" },
    };

    const response = await invokeModel(contents, config);
    return response;
  } catch (error) {
    throw error;
  }
};

export { convertReceiptToJSON, getAiInsights };
