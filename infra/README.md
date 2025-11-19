CDK Infra

Requirements:
- Node 20
- AWS CDK v2 installed globally: `npm install -g aws-cdk@2`
- From infra/ run `npm install` then `cdk bootstrap` and `cdk deploy`

The stack creates:
- DynamoDB table
- Lambda function (backend handler)
- HTTP API (API Gateway v2) with routes proxied to Lambda
