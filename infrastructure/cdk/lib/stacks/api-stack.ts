import * as cdk from 'aws-cdk-lib';
import * as apigateway from 'aws-cdk-lib/aws-apigateway';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as nodejs from 'aws-cdk-lib/aws-lambda-nodejs';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/environment';
import * as path from 'path';

export interface ApiStackProps extends cdk.StackProps {
  config: EnvironmentConfig;
  userPool: cognito.UserPool;
  usersTable: dynamodb.Table;
  doctorsTable: dynamodb.Table;
  consultationsTable: dynamodb.Table;
  messagesTable: dynamodb.Table;
  assignmentsTable: dynamodb.Table;
  emailVerificationTokensTable: dynamodb.Table;
  guidedSessionsTable: dynamodb.Table;
  patientsTable: dynamodb.Table;
  consultationsBucket: s3.Bucket;
  sendEmailPolicy: iam.ManagedPolicy;
}

export class ApiStack extends cdk.Stack {
  public readonly api: apigateway.RestApi;
  public readonly authorizer: apigateway.CognitoUserPoolsAuthorizer;

  constructor(scope: Construct, id: string, props: ApiStackProps) {
    super(scope, id, props);

    const { config } = props;

    // API Gateway
    this.api = new apigateway.RestApi(this, 'EntangleApi', {
      restApiName: `${config.projectName}-api-${config.stage}`,
      description: 'Entangle Platform Unified API',
      deployOptions: {
        stageName: config.stage,
        tracingEnabled: true,
        loggingLevel: apigateway.MethodLoggingLevel.INFO,
        dataTraceEnabled: true,
      },
      defaultCorsPreflightOptions: {
        allowOrigins: ['http://localhost:3000', 'https://app.entanglecare.com'],
        allowMethods: apigateway.Cors.ALL_METHODS,
        allowHeaders: [
          'Content-Type',
          'X-Amz-Date',
          'Authorization',
          'X-Api-Key',
          'X-Amz-Security-Token',
          'X-Amz-User-Agent',
        ],
        allowCredentials: false,
      },
    });

    // Cognito Authorizer
    this.authorizer = new apigateway.CognitoUserPoolsAuthorizer(this, 'CognitoAuthorizer', {
      cognitoUserPools: [props.userPool],
      authorizerName: 'CognitoAuthorizer',
      identitySource: 'method.request.header.Authorization',
    });

    // Common Lambda environment variables
    const commonEnv = {
      STAGE: config.stage,
      REGION: config.region,
      USERS_TABLE: props.usersTable.tableName,
      DOCTORS_TABLE: props.doctorsTable.tableName,
      CONSULTATIONS_TABLE: props.consultationsTable.tableName,
      MESSAGES_TABLE: props.messagesTable.tableName,
      ASSIGNMENTS_TABLE: props.assignmentsTable.tableName,
      VERIFICATION_TOKENS_TABLE: props.emailVerificationTokensTable.tableName,
      GUIDED_SESSIONS_TABLE: props.guidedSessionsTable.tableName,
      PATIENTS_TABLE: props.patientsTable.tableName,
      S3_BUCKET: props.consultationsBucket.bucketName,
      COGNITO_USER_POOL_ID: props.userPool.userPoolId,
      FROM_EMAIL: config.fromEmail,
    };

    // Backend services root path
    const backendRoot = path.join(__dirname, '../../../../backend');

    // ============================================================
    // AUTH SERVICE
    // ============================================================
    const authResource = this.api.root.addResource('auth');

    this.createAuthService(authResource, commonEnv, props, backendRoot);

    // ============================================================
    // ADMIN SERVICE
    // ============================================================
    const adminResource = this.api.root.addResource('admin');

    this.createAdminService(adminResource, commonEnv, props, backendRoot);

    // ============================================================
    // CONSULTATION SERVICE
    // ============================================================
    const consultationsResource = this.api.root.addResource('consultations');
    const guidedSessionsResource = this.api.root.addResource('guided-sessions');

    this.createConsultationService(consultationsResource, guidedSessionsResource, commonEnv, props, backendRoot);

    // ============================================================
    // PATIENT SERVICE
    // ============================================================
    const patientsResource = this.api.root.addResource('patients');
    const doctorsResource = this.api.root.addResource('doctors');
    const usersResource = this.api.root.addResource('users');

    this.createPatientService(patientsResource, doctorsResource, usersResource, commonEnv, props, backendRoot);

    // Outputs
    new cdk.CfnOutput(this, 'ApiUrl', {
      value: this.api.url,
      description: 'Unified API Gateway URL',
      exportName: `${config.projectName}-${config.stage}-ApiUrl`,
    });

    new cdk.CfnOutput(this, 'ApiId', {
      value: this.api.restApiId,
      description: 'API Gateway ID',
      exportName: `${config.projectName}-${config.stage}-ApiId`,
    });

    // Tags
    cdk.Tags.of(this).add('Stack', 'ApiStack');
    Object.entries(config.tags).forEach(([key, value]) => {
      cdk.Tags.of(this).add(key, value);
    });
  }

  private createAuthService(
    authResource: apigateway.Resource,
    commonEnv: Record<string, string>,
    props: ApiStackProps,
    backendRoot: string
  ): void {
    // Login
    const loginFunction = this.createLambdaFunction('LoginFunction', {
      entry: path.join(backendRoot, 'auth-service/src/handlers/login.ts'),
      environment: commonEnv,
    }, props);

    authResource.addResource('login').addMethod('POST', new apigateway.LambdaIntegration(loginFunction));

    // Patient Login
    const patientLoginFunction = this.createLambdaFunction('PatientLoginFunction', {
      entry: path.join(backendRoot, 'auth-service/src/handlers/patientLogin.ts'),
      environment: commonEnv,
    }, props);

    authResource.addResource('patient').addResource('login').addMethod('POST', new apigateway.LambdaIntegration(patientLoginFunction));

    // Register
    const registerFunction = this.createLambdaFunction('RegisterFunction', {
      entry: path.join(backendRoot, 'auth-service/src/handlers/register.ts'),
      environment: commonEnv,
    }, props);

    authResource.addResource('register').addMethod('POST', new apigateway.LambdaIntegration(registerFunction));

    // Add more auth functions as needed...
  }

  private createAdminService(
    adminResource: apigateway.Resource,
    commonEnv: Record<string, string>,
    props: ApiStackProps,
    backendRoot: string
  ): void {
    // Get all users
    const getAllUsersFunction = this.createLambdaFunction('GetAllUsersFunction', {
      entry: path.join(backendRoot, 'admin-service/handler.js'),
      handler: 'getAllUsers',
      environment: commonEnv,
    }, props);

    adminResource.addResource('users').addMethod('GET', new apigateway.LambdaIntegration(getAllUsersFunction), {
      authorizer: this.authorizer,
    });

    // Add more admin functions as needed...
  }

  private createConsultationService(
    consultationsResource: apigateway.Resource,
    guidedSessionsResource: apigateway.Resource,
    commonEnv: Record<string, string>,
    props: ApiStackProps,
    backendRoot: string
  ): void {
    // Create consultation
    const createConsultationFunction = this.createLambdaFunction('CreateConsultationFunction', {
      entry: path.join(backendRoot, 'consultation-service/handler.js'),
      handler: 'createConsultation',
      environment: commonEnv,
    }, props);

    consultationsResource.addMethod('POST', new apigateway.LambdaIntegration(createConsultationFunction));

    // Grant S3 permissions
    props.consultationsBucket.grantReadWrite(createConsultationFunction);

    // Add more consultation functions as needed...
  }

  private createPatientService(
    patientsResource: apigateway.Resource,
    doctorsResource: apigateway.Resource,
    usersResource: apigateway.Resource,
    commonEnv: Record<string, string>,
    props: ApiStackProps,
    backendRoot: string
  ): void {
    // Extended environment for patient service (includes OpenAI)
    const patientEnv = {
      ...commonEnv,
      OPENAI_API_KEY_PARAM: `/entangle/${props.config.stage}/ai-key`,
    };

    // Create patient
    const createPatientFunction = this.createLambdaFunction('CreatePatientFunction', {
      entry: path.join(backendRoot, 'patient-service/handler.js'),
      handler: 'handler',
      environment: patientEnv,
    }, props);

    // Grant SSM parameter access for OpenAI key
    createPatientFunction.addToRolePolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: ['ssm:GetParameter', 'ssm:GetParameters'],
      resources: [`arn:aws:ssm:${props.config.region}:*:parameter/entangle/${props.config.stage}/ai-key`],
    }));

    patientsResource.addMethod('POST', new apigateway.LambdaIntegration(createPatientFunction), {
      authorizer: this.authorizer,
    });

    // Get doctor's patients
    const getDoctorPatientsResource = doctorsResource
      .addResource('{doctorId}')
      .addResource('patients');

    getDoctorPatientsResource.addMethod('GET', new apigateway.LambdaIntegration(createPatientFunction), {
      authorizer: this.authorizer,
    });

    // Add more patient functions as needed...
  }

  private createLambdaFunction(
    id: string,
    config: {
      entry: string;
      handler?: string;
      environment: Record<string, string>;
    },
    props: ApiStackProps
  ): lambda.Function {
    const func = new lambda.Function(this, id, {
      runtime: lambda.Runtime.NODEJS_18_X,
      handler: config.handler || 'handler',
      code: lambda.Code.fromAsset(path.dirname(config.entry)),
      environment: config.environment,
      timeout: cdk.Duration.seconds(props.config.lambdaTimeout),
      memorySize: props.config.lambdaMemory,
    });

    // Grant DynamoDB permissions
    props.usersTable.grantReadWriteData(func);
    props.doctorsTable.grantReadWriteData(func);
    props.consultationsTable.grantReadWriteData(func);
    props.messagesTable.grantReadWriteData(func);
    props.assignmentsTable.grantReadWriteData(func);
    props.emailVerificationTokensTable.grantReadWriteData(func);
    props.guidedSessionsTable.grantReadWriteData(func);
    props.patientsTable.grantReadWriteData(func);

    // Grant Cognito permissions
    func.addToRolePolicy(new iam.PolicyStatement({
      effect: iam.Effect.ALLOW,
      actions: [
        'cognito-idp:AdminInitiateAuth',
        'cognito-idp:AdminCreateUser',
        'cognito-idp:AdminGetUser',
        'cognito-idp:AdminUpdateUserAttributes',
        'cognito-idp:AdminDeleteUser',
        'cognito-idp:AdminConfirmSignUp',
        'cognito-idp:AdminSetUserPassword',
      ],
      resources: [props.userPool.userPoolArn],
    }));

    // Attach SES policy
    props.sendEmailPolicy.attachToRole(func.role!);

    return func;
  }
}
