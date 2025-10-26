export interface EnvironmentConfig {
  account?: string;
  region: string;
  stage: string;
  projectName: string;
  domainName: string;

  // DynamoDB
  dynamodbBillingMode: 'PAY_PER_REQUEST' | 'PROVISIONED';
  enableBackup: boolean;

  // Lambda
  lambdaMemory: number;
  lambdaTimeout: number;

  // Cognito
  cognitoCallbackUrls: string[];
  cognitoLogoutUrls: string[];

  // SES
  fromEmail: string;

  // Tags
  tags: {
    [key: string]: string;
  };
}

export const environments: Record<string, EnvironmentConfig> = {
  dev: {
    region: 'ap-northeast-2',
    stage: 'dev',
    projectName: 'entangle-v2', // Changed to avoid conflict with existing resources
    domainName: 'entanglecare.com',
    dynamodbBillingMode: 'PAY_PER_REQUEST',
    enableBackup: false,
    lambdaMemory: 512,
    lambdaTimeout: 30,
    cognitoCallbackUrls: [
      'http://localhost:3000/callback',
      'https://app.entanglecare.com/callback',
    ],
    cognitoLogoutUrls: [
      'http://localhost:3000/logout',
      'https://app.entanglecare.com/logout',
    ],
    fromEmail: 'no-reply@entanglecare.com',
    tags: {
      Environment: 'dev',
      Project: 'entangle',
      ManagedBy: 'cdk',
    },
  },
  prod: {
    region: 'ap-northeast-2',
    stage: 'prod',
    projectName: 'entangle',
    domainName: 'entanglecare.com',
    dynamodbBillingMode: 'PAY_PER_REQUEST',
    enableBackup: true,
    lambdaMemory: 1024,
    lambdaTimeout: 30,
    cognitoCallbackUrls: [
      'https://app.entanglecare.com/callback',
    ],
    cognitoLogoutUrls: [
      'https://app.entanglecare.com/logout',
    ],
    fromEmail: 'no-reply@entanglecare.com',
    tags: {
      Environment: 'prod',
      Project: 'entangle',
      ManagedBy: 'cdk',
    },
  },
};

export function getEnvironmentConfig(stage: string): EnvironmentConfig {
  const config = environments[stage];
  if (!config) {
    throw new Error(`Unknown environment: ${stage}`);
  }
  return config;
}
