#!/usr/bin/env node
import * as cdk from 'aws-cdk-lib';
import { AuthStack } from '../lib/stacks/auth-stack';
import { DatabaseStack } from '../lib/stacks/database-stack';
import { StorageStack } from '../lib/stacks/storage-stack';
import { EmailStack } from '../lib/stacks/email-stack';
// import { ApiStack } from '../lib/stacks/api-stack';
import { getEnvironmentConfig } from '../lib/config/environment';

const app = new cdk.App();

// Get environment from context or default to 'dev'
const stage = app.node.tryGetContext('stage') || process.env.STAGE || 'dev';
const config = getEnvironmentConfig(stage);

// Environment configuration for AWS account and region
const env = {
  account: process.env.CDK_DEFAULT_ACCOUNT,
  region: config.region,
};

// Stack naming prefix
const stackPrefix = `${config.projectName}-${config.stage}`;

// 1. Auth Stack (Cognito)
const authStack = new AuthStack(app, `${stackPrefix}-AuthStack`, {
  env,
  config,
  stackName: `${stackPrefix}-auth`,
  description: 'Cognito User Pool and Client for Entangle Platform',
});

// 2. Database Stack (DynamoDB)
const databaseStack = new DatabaseStack(app, `${stackPrefix}-DatabaseStack`, {
  env,
  config,
  stackName: `${stackPrefix}-database`,
  description: 'DynamoDB tables for Entangle Platform',
});

// 3. Storage Stack (S3)
const storageStack = new StorageStack(app, `${stackPrefix}-StorageStack`, {
  env,
  config,
  stackName: `${stackPrefix}-storage`,
  description: 'S3 buckets for Entangle Platform',
});

// 4. Email Stack (SES)
const emailStack = new EmailStack(app, `${stackPrefix}-EmailStack`, {
  env,
  config,
  stackName: `${stackPrefix}-email`,
  description: 'SES configuration for Entangle Platform',
});

// 5. API Stack (Lambda + API Gateway)
// TODO: Temporarily disabled for initial deployment
// const apiStack = new ApiStack(app, `${stackPrefix}-ApiStack`, {
//   env,
//   config,
//   stackName: `${stackPrefix}-api`,
//   description: 'Unified API Gateway and Lambda functions for Entangle Platform',
//   userPool: authStack.userPool,
//   usersTable: databaseStack.usersTable,
//   doctorsTable: databaseStack.doctorsTable,
//   consultationsTable: databaseStack.consultationsTable,
//   messagesTable: databaseStack.messagesTable,
//   assignmentsTable: databaseStack.assignmentsTable,
//   emailVerificationTokensTable: databaseStack.emailVerificationTokensTable,
//   guidedSessionsTable: databaseStack.guidedSessionsTable,
//   patientsTable: databaseStack.patientsTable,
//   consultationsBucket: storageStack.consultationsBucket,
//   sendEmailPolicy: emailStack.sendEmailPolicy,
//});

// Stack dependencies
// apiStack.addDependency(authStack);
// apiStack.addDependency(databaseStack);
// apiStack.addDependency(storageStack);
// apiStack.addDependency(emailStack);

// Add tags to all stacks
cdk.Tags.of(app).add('Project', config.projectName);
cdk.Tags.of(app).add('Environment', config.stage);
cdk.Tags.of(app).add('ManagedBy', 'cdk');

// Synthesize the app (REQUIRED!)
app.synth();