import { CognitoJwtVerifier } from "aws-jwt-verify";

const verifier = CognitoJwtVerifier.create({
  userPoolId: process.env.COGNITO_USER_POOL_ID,
  clientId: process.env.COGNITO_CLIENT_ID,
  tokenUse: "id",
});

const checkAuthToken = async (req, res, next) => {
  try {
    // authorization header will be of this format: "Bearer ej..."
    const idToken = req.headers?.authorization?.split(" ")[1];
    if (!idToken) {
      return res.status(401).json({
        errorCode: "UNAUTHORIZED",
      });
    }

    const verifyResponse = await verifier.verify(idToken);

    req.sub = verifyResponse.sub;
    next();
  } catch (error) {
    if (error.name === "JwtExpiredError") {
      return res.status(401).json({
        errorCode: "TOKEN_EXPIRED",
      });
    }
    return res.status(401).json({
      errorCode: "WRONG_TOKEN",
    });
  }
};

export { checkAuthToken };
