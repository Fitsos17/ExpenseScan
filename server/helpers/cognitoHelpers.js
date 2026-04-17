import {
  AuthFlowType,
  CognitoIdentityProviderClient,
  ConfirmSignUpCommand,
  InitiateAuthCommand,
  ResendConfirmationCodeCommand,
  SignUpCommand,
} from "@aws-sdk/client-cognito-identity-provider";
import { sendPutCommand } from "./ddbHelpers.js";

const userPoolClient = new CognitoIdentityProviderClient();

// get the userSub out of the idToken
const getUserSub = (idToken) =>
  JSON.parse(Buffer.from(idToken.split(".")[1], "base64").toString()).sub;

const createUserEntityInDDB = async (idToken) => {
  try {
    await sendPutCommand({
      tableName: process.env.DYNAMODB_RECEIPTS_TABLE_NAME,
      item: {
        userSub: getUserSub(idToken),
        metadata: "PROFILE",
        totalVolume: 0,
        receiptCount: 0,
        aiInsight: "",
        createdAt: new Date().toISOString(),
        categories: {
          Food_And_Dining: 0,
          Groceries: 0,
          Transport: 0,
          Entertainment: 0,
          Health_And_Pharmacy: 0,
          Shopping: 0,
          Utilities: 0,
          Subscriptions: 0,
          Other: 0,
        },
      },
      conditionExpression: "attribute_not_exists(userSub)",
    });
  } catch (dbError) {
    // if the error is ConditionalCheckFailedException, it means the user
    // already has a PROFILE, so we ignore
    if (dbError.name !== "ConditionalCheckFailedException") {
      console.error("Failed to initialize user in DynamoDB:", dbError);
      // do NOT throw here, we still want the user to get their token and log in
    }
  }
};

const signUpUser = async (userSignUpObject) => {
  try {
    const input = {
      ClientId: process.env.COGNITO_CLIENT_ID,
      Username: userSignUpObject.username,
      Password: userSignUpObject.password,
      UserAttributes: [{ Name: "email", Value: userSignUpObject.email }],
    };

    const command = new SignUpCommand(input);

    const response = await userPoolClient.send(command);

    return {
      userSub: response.UserSub,
    };
  } catch (error) {
    console.error(`An error occured in signing up user: ${error}`);
    throw error;
  }
};

const confirmUser = async (userConfirmObject) => {
  try {
    const input = {
      ClientId: process.env.COGNITO_CLIENT_ID,
      Username: userConfirmObject.username,
      ConfirmationCode: userConfirmObject.code,
    };
    const command = new ConfirmSignUpCommand(input);

    await userPoolClient.send(command);
  } catch (error) {
    console.error(`An error occured in confirming user's email: ${error}`);
    throw error;
  }
};

const signInUser = async (userSignInObject) => {
  try {
    const input = {
      ClientId: process.env.COGNITO_CLIENT_ID,
      AuthFlow: AuthFlowType.USER_PASSWORD_AUTH,
      AuthParameters: {
        USERNAME: userSignInObject.username,
        PASSWORD: userSignInObject.password,
      },
    };

    const command = new InitiateAuthCommand(input);

    const response = await userPoolClient.send(command);
    const idToken = response.AuthenticationResult.IdToken;

    // create user entity if he is signing in first time
    // after confirming email
    await createUserEntityInDDB(idToken);

    return idToken;
  } catch (error) {
    console.error(`An error occured in signing in user: ${error}`);
    throw error;
  }
};

const resendVerificationCode = async (username) => {
  try {
    const command = new ResendConfirmationCodeCommand({
      ClientId: process.env.COGNITO_CLIENT_ID,
      Username: username,
    });

    await userPoolClient.send(command);
  } catch (error) {
    console.error("Error in resending verification code: " + error.message);
    throw error;
  }
};

export { signUpUser, signInUser, confirmUser, resendVerificationCode };
