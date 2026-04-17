import { CfnOutput, RemovalPolicy } from "aws-cdk-lib";
import { UserPool, VerificationEmailStyle } from "aws-cdk-lib/aws-cognito";
import { Construct } from "constructs";

class Cognito extends Construct {
  constructor(scope, id) {
    super(scope, id);

    const expensesPool = new UserPool(this, "expensesUserPool", {
      removalPolicy: RemovalPolicy.DESTROY,
      userPoolName: "expensesUserPool",
      signInCaseSensitive: false,
      selfSignUpEnabled: true,

      passwordPolicy: {
        minLength: 8,
        requireDigits: true,
        requireUppercase: true,
        requireSymbols: true,
      },

      standardAttributes: {
        email: { required: true, mutable: true },
      },
      autoVerify: { email: true },

      userVerification: {
        emailSubject: "Verify your ExpenseScan account! 🎯",
        emailBody: `
          <h1>Welcome to ExpenseScan</h1>
          <p>To start scanning your tickets, please enter this code on /confirm/{username} route :</p>
          <h2 style="color: #1a2a6c;">{####}</h2>
          <p>This code will expire in 24 hours.</p>
        `,
        emailStyle: VerificationEmailStyle.CODE, // Ensures it sends a 6-digit code
      },

      signInAliases: { username: true },
    });

    const expensesPoolClient = expensesPool.addClient("expensesPoolClient", {
      userPoolClientName: "expensesPoolClient",
      authFlows: {
        userPassword: true,
      },
    });

    new CfnOutput(this, "userPoolIdOutput", {
      value: expensesPool.userPoolId,
      exportName: "userPoolIdOutput",
    });

    new CfnOutput(this, "userPoolClientIdOutput", {
      value: expensesPoolClient.userPoolClientId,
      exportName: "userPoolClientIdOutput",
    });
  }
}

export default Cognito;
