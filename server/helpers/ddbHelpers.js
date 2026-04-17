import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import {
  DeleteCommand,
  DynamoDBDocumentClient,
  PutCommand,
  QueryCommand,
  TransactWriteCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";

const ddbClient = new DynamoDBClient();
const docClient = DynamoDBDocumentClient.from(ddbClient);

const sendPutCommand = async (putParams) => {
  try {
    const input = {
      TableName: putParams.tableName,
      Item: putParams.item,
    };

    if ("conditionExpression" in putParams) {
      input.ConditionExpression = putParams.conditionExpression;
    }

    const command = new PutCommand(input);

    await docClient.send(command);

    return 200;
  } catch (error) {
    console.error(
      `An error occured in uploading item to ddb: ${error.message}`,
    );
    throw error;
  }
};

const sendQueryCommand = async (queryParams) => {
  try {
    const input = {
      TableName: queryParams.tableName,
      KeyConditionExpression: queryParams.conditionExpression,
    };

    if ("expressionAttributeValues" in queryParams) {
      input.ExpressionAttributeValues = queryParams.expressionAttributeValues;
    }
    if ("projectionExpression" in queryParams) {
      input.ProjectionExpression = queryParams.projectionExpression;
    }
    if ("expressionAttributeNames" in queryParams) {
      input.ExpressionAttributeNames = queryParams.expressionAttributeNames;
    }
    if ("limit" in queryParams) {
      input.Limit = queryParams.limit;
    }
    if ("scanIndexForward" in queryParams) {
      input.ScanIndexForward = queryParams.scanIndexForward;
    }

    const command = new QueryCommand(input);
    const response = await docClient.send(command);

    if (response.Items.length > 1) {
      return response.Items;
    } else if (response.Items.length == 1) {
      return response.Items[0];
    } else return null;
  } catch (error) {
    console.error(`An error occured in sending query command: ${error}`);
    throw error;
  }
};

const sendTransactWriteCommand = async (transactWriteParams) => {
  // use TransactWrite wherever we need 2 or more transactions to
  // be executed as 1 request. Much faster, though much more expensive. But
  // it is better for some functionallity, like receipt uploads. If the update
  // command for the profile stats fails, then we need to delete the item uploaded.
  //  With TransactWrite, the whole request does not execute if 1 fails.
  try {
    const command = new TransactWriteCommand({
      TransactItems: transactWriteParams,
    });

    await docClient.send(command);
  } catch (error) {
    console.error(
      `An error occured in sending transact write command: ${error}`,
    );
    throw error;
  }
};

export { sendPutCommand, sendQueryCommand, sendTransactWriteCommand };
