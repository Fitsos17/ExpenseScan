import { Stack } from "aws-cdk-lib";
import Database from "./dynamodb.js";
import Cognito from "./cognito.js";

class AwsResourcesStack extends Stack {
  constructor(scope, id, props) {
    super(scope, id, props);

    new Database(this, "resourcesDB");
    new Cognito(this, "resourcesPool");
  }
}

export default AwsResourcesStack;
