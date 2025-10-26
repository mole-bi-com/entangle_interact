import * as cdk from 'aws-cdk-lib';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/environment';

export interface DatabaseStackProps extends cdk.StackProps {
  config: EnvironmentConfig;
}

export class DatabaseStack extends cdk.Stack {
  public readonly usersTable: dynamodb.Table;
  public readonly doctorsTable: dynamodb.Table;
  public readonly consultationsTable: dynamodb.Table;
  public readonly messagesTable: dynamodb.Table;
  public readonly assignmentsTable: dynamodb.Table;
  public readonly emailVerificationTokensTable: dynamodb.Table;
  public readonly guidedSessionsTable: dynamodb.Table;
  public readonly patientsTable: dynamodb.ITable;

  constructor(scope: Construct, id: string, props: DatabaseStackProps) {
    super(scope, id, props);

    const { config } = props;
    const removalPolicy = config.stage === 'prod' ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY;

    // 1. Users Table
    this.usersTable = new dynamodb.Table(this, 'UsersTable', {
      tableName: `${config.projectName}-users-${config.stage}`,
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      billingMode: config.dynamodbBillingMode === 'PAY_PER_REQUEST'
        ? dynamodb.BillingMode.PAY_PER_REQUEST
        : dynamodb.BillingMode.PROVISIONED,
      pointInTimeRecoverySpecification: config.enableBackup ? { pointInTimeRecoveryEnabled: true } : undefined,
      removalPolicy,
    });

    this.usersTable.addGlobalSecondaryIndex({
      indexName: 'email-index',
      partitionKey: { name: 'email', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // 2. Doctors Table
    this.doctorsTable = new dynamodb.Table(this, 'DoctorsTable', {
      tableName: `${config.projectName}-doctors-${config.stage}`,
      partitionKey: { name: 'doctorId', type: dynamodb.AttributeType.STRING },
      billingMode: config.dynamodbBillingMode === 'PAY_PER_REQUEST'
        ? dynamodb.BillingMode.PAY_PER_REQUEST
        : dynamodb.BillingMode.PROVISIONED,
      pointInTimeRecoverySpecification: config.enableBackup ? { pointInTimeRecoveryEnabled: true } : undefined,
      removalPolicy,
    });

    this.doctorsTable.addGlobalSecondaryIndex({
      indexName: 'hospital-index',
      partitionKey: { name: 'hospital', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // 3. Consultations Table
    this.consultationsTable = new dynamodb.Table(this, 'ConsultationsTable', {
      tableName: `${config.projectName}-consultations-${config.stage}`,
      partitionKey: { name: 'sessionId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'timestamp', type: dynamodb.AttributeType.STRING },
      billingMode: config.dynamodbBillingMode === 'PAY_PER_REQUEST'
        ? dynamodb.BillingMode.PAY_PER_REQUEST
        : dynamodb.BillingMode.PROVISIONED,
      pointInTimeRecoverySpecification: config.enableBackup ? { pointInTimeRecoveryEnabled: true } : undefined,
      removalPolicy,
    });

    this.consultationsTable.addGlobalSecondaryIndex({
      indexName: 'userId-index',
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'timestamp', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    this.consultationsTable.addGlobalSecondaryIndex({
      indexName: 'doctorId-index',
      partitionKey: { name: 'doctorId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'timestamp', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // 4. Messages Table
    this.messagesTable = new dynamodb.Table(this, 'MessagesTable', {
      tableName: `${config.projectName}-messages-${config.stage}`,
      partitionKey: { name: 'sessionId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'messageId', type: dynamodb.AttributeType.STRING },
      billingMode: config.dynamodbBillingMode === 'PAY_PER_REQUEST'
        ? dynamodb.BillingMode.PAY_PER_REQUEST
        : dynamodb.BillingMode.PROVISIONED,
      timeToLiveAttribute: 'expiresAt',
      pointInTimeRecoverySpecification: config.enableBackup ? { pointInTimeRecoveryEnabled: true } : undefined,
      removalPolicy,
    });

    // 5. User-Doctor Assignments Table
    this.assignmentsTable = new dynamodb.Table(this, 'AssignmentsTable', {
      tableName: `${config.projectName}-assignments-${config.stage}`,
      partitionKey: { name: 'userId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'doctorId', type: dynamodb.AttributeType.STRING },
      billingMode: config.dynamodbBillingMode === 'PAY_PER_REQUEST'
        ? dynamodb.BillingMode.PAY_PER_REQUEST
        : dynamodb.BillingMode.PROVISIONED,
      pointInTimeRecoverySpecification: config.enableBackup ? { pointInTimeRecoveryEnabled: true } : undefined,
      removalPolicy,
    });

    this.assignmentsTable.addGlobalSecondaryIndex({
      indexName: 'doctorId-index',
      partitionKey: { name: 'doctorId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'assignedAt', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // 6. Email Verification Tokens Table
    this.emailVerificationTokensTable = new dynamodb.Table(this, 'EmailVerificationTokensTable', {
      tableName: `${config.projectName}-email-verification-tokens-${config.stage}`,
      partitionKey: { name: 'email', type: dynamodb.AttributeType.STRING },
      billingMode: config.dynamodbBillingMode === 'PAY_PER_REQUEST'
        ? dynamodb.BillingMode.PAY_PER_REQUEST
        : dynamodb.BillingMode.PROVISIONED,
      timeToLiveAttribute: 'expiresAt',
      pointInTimeRecoverySpecification: config.enableBackup ? { pointInTimeRecoveryEnabled: true } : undefined,
      removalPolicy,
    });

    this.emailVerificationTokensTable.addGlobalSecondaryIndex({
      indexName: 'token-index',
      partitionKey: { name: 'token', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // 7. Guided Sessions Table (from consultation-service)
    this.guidedSessionsTable = new dynamodb.Table(this, 'GuidedSessionsTable', {
      tableName: `${config.projectName}-guided-sessions-${config.stage}`,
      partitionKey: { name: 'sessionId', type: dynamodb.AttributeType.STRING },
      billingMode: config.dynamodbBillingMode === 'PAY_PER_REQUEST'
        ? dynamodb.BillingMode.PAY_PER_REQUEST
        : dynamodb.BillingMode.PROVISIONED,
      pointInTimeRecoverySpecification: config.enableBackup ? { pointInTimeRecoveryEnabled: true } : undefined,
      removalPolicy,
    });

    this.guidedSessionsTable.addGlobalSecondaryIndex({
      indexName: 'patientId-startedAt-index',
      partitionKey: { name: 'patientId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'startedAt', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    this.guidedSessionsTable.addGlobalSecondaryIndex({
      indexName: 'doctorId-startedAt-index',
      partitionKey: { name: 'doctorId', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'startedAt', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    this.guidedSessionsTable.addGlobalSecondaryIndex({
      indexName: 'status-startedAt-index',
      partitionKey: { name: 'status', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'startedAt', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    // 8. Patients Table (from patient-service)
    // Create table for all stages (unified to prod-only deployment)
    const patientsTable = new dynamodb.Table(this, 'PatientsTable', {
      tableName: `${config.projectName}-patients-${config.stage}`,
      partitionKey: { name: 'patient_number', type: dynamodb.AttributeType.STRING },
      billingMode: config.dynamodbBillingMode === 'PAY_PER_REQUEST'
        ? dynamodb.BillingMode.PAY_PER_REQUEST
        : dynamodb.BillingMode.PROVISIONED,
      pointInTimeRecoverySpecification: config.enableBackup ? { pointInTimeRecoveryEnabled: true } : undefined,
      removalPolicy,
    });

    patientsTable.addGlobalSecondaryIndex({
      indexName: 'AssignedDoctorIndex',
      partitionKey: { name: 'assigned_doctor_id', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'surgery_date', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    patientsTable.addGlobalSecondaryIndex({
      indexName: 'SurgeryDateIndex',
      partitionKey: { name: 'surgery_date', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'surgery_time', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    patientsTable.addGlobalSecondaryIndex({
      indexName: 'StatusIndex',
      partitionKey: { name: 'status', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'created_at', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    patientsTable.addGlobalSecondaryIndex({
      indexName: 'UserIdIndex',
      partitionKey: { name: 'user_id', type: dynamodb.AttributeType.STRING },
      projectionType: dynamodb.ProjectionType.ALL,
    });

    this.patientsTable = patientsTable;

    // Outputs
    new cdk.CfnOutput(this, 'UsersTableName', {
      value: this.usersTable.tableName,
      exportName: `${config.projectName}-${config.stage}-UsersTableName`,
    });

    new cdk.CfnOutput(this, 'DoctorsTableName', {
      value: this.doctorsTable.tableName,
      exportName: `${config.projectName}-${config.stage}-DoctorsTableName`,
    });

    new cdk.CfnOutput(this, 'PatientsTableName', {
      value: this.patientsTable.tableName,
      exportName: `${config.projectName}-${config.stage}-PatientsTableName`,
    });

    // Tags
    cdk.Tags.of(this).add('Stack', 'DatabaseStack');
    Object.entries(config.tags).forEach(([key, value]) => {
      cdk.Tags.of(this).add(key, value);
    });
  }
}
