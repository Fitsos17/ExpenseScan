import { Router } from "express";
import {
  signUpUser,
  confirmUser,
  signInUser,
  resendVerificationCode,
} from "../helpers/cognitoHelpers.js";

const authRoute = Router();

authRoute.post("/signup", async (req, res) => {
  try {
    if (
      !req.body ||
      !req.body.username ||
      !req.body.password ||
      !req.body.email
    ) {
      return res.status(400).json({
        errorCode: "SIGNUP_INFO_MISSING",
        errorMessage:
          "Please provide a username, password and email for signup",
      });
    }

    const response = await signUpUser({
      username: req.body.username,
      password: req.body.password,
      email: req.body.email,
    });

    return res.status(200).json({
      body: `User: ${req.body.username} created successfully.`,
      userSub: response.userSub,
    });
  } catch (error) {
    if (error.name === "UsernameExistsException") {
      return res.status(400).json({
        errorCode: "USERNAME_EXISTS",
      });
    } else if (error.name === "InvalidPasswordException") {
      return res.status(400).json({
        errorCode: "WEAK_PASSWORD",
      });
    }
    console.error(`Error occured in user signup: ${error.message}`);
    return res.status(500).json({
      errorCode: `INTERNAL_SERVER_ERROR`,
    });
  }
});

authRoute.post("/confirmUserEmail", async (req, res) => {
  try {
    if (!req.body.username || !req.body.code) {
      return res.status(400).json({
        errorCode: "MISSING_USERNAME_CODE",
      });
    }

    await confirmUser({ username: req.body.username, code: req.body.code });
    return res.status(200).json({
      body: `Account verified, welcome ${req.body.username}! You are now able to login.`,
    });
  } catch (error) {
    if (error.name === "CodeMismatchException") {
      return res.status(400).json({
        errorCode: "INVALID_CODE",
      });
    } else if (error.name === "ExpiredCodeException") {
      await resendVerificationCode(req.body.username);
      return res.status(400).json({
        errorCode: "EXPIRED_CODE",
      });
    } else if (error.name === "UserNotFoundException") {
      return res.status(400).json({
        errorCode: "USER_NOT_FOUND",
      });
    }
    console.error(`Error occured in confirming user email: ${error.message}`);
    return res.status(500).json({
      errorCode: "INTERNAL_SERVER_ERROR",
    });
  }
});

authRoute.post("/signin", async (req, res) => {
  try {
    if (!req.body || !req.body.username || !req.body.password) {
      return res.status(400).json({
        errorCode: "SIGNIN_INFO_MISSING",
      });
    }

    const idToken = await signInUser({
      username: req.body.username,
      password: req.body.password,
    });

    return res.status(200).json({
      body: `Signed in as ${req.body.username} successfully!`,
      idToken: idToken,
    });
  } catch (error) {
    if (
      error.name === "NotAuthorizedException" ||
      error.name === "UserNotFoundException"
    ) {
      return res.status(401).json({
        errorCode: "INCORRECT_CREDENTIALS",
      });
    } else if (error.name === "UserNotConfirmedException") {
      return res.status(401).json({
        errorCode: "EMAIL_NOT_VERIFIED",
      });
    }
    console.error(`Error occured in signing in: ${error.message}`);
    return res.status(500).json({
      errorCode: "INTERNAL_SERVER_ERROR",
    });
  }
});

export default authRoute;
