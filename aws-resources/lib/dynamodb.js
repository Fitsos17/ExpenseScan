import { CfnOutput, RemovalPolicy } from "aws-cdk-lib";
import { TableV2, AttributeType, Billing } from "aws-cdk-lib/aws-dynamodb";
import { Construct } from "constructs";

class Database extends Construct {
  constructor(scope, id) {
    super(scope, id);

    const expensesTable = new TableV2(this, "expensesTable", {
      // add the node address in the end to generate a unique
      // id that is dependant on the position of this code.
      // (if this code changes position, addr hash will change)
      tableName: `expensesTable-${this.node.addr}`,
      partitionKey: { name: "userSub", type: AttributeType.STRING },
      // we use the nice feature of ddb: overload the METADATA
      // "PROFILE" when we generate userData, like ai insight and category totals
      // "PROFILE#dateCompleted#receiptId" for the receipts
      sortKey: { name: "metadata", type: AttributeType.STRING },
      removalPolicy: RemovalPolicy.DESTROY,
      billing: Billing.onDemand(),
    });

    new CfnOutput(this, "expensesTableOutput", {
      value: expensesTable.tableName,
      exportName: "expensesTableOutput",
    });
  }
}

export default Database;
