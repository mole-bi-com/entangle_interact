import * as cdk from 'aws-cdk-lib';
import * as s3 from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/environment';

export interface StorageStackProps extends cdk.StackProps {
  config: EnvironmentConfig;
}

export class StorageStack extends cdk.Stack {
  public readonly consultationsBucket: s3.IBucket;

  constructor(scope: Construct, id: string, props: StorageStackProps) {
    super(scope, id, props);

    const { config } = props;

    // S3 Bucket for consultations
    // For production, import the existing bucket created by Serverless Framework
    // For dev, create a new bucket
    if (config.stage === 'prod') {
      // Import existing production bucket (created by Serverless Framework)
      this.consultationsBucket = s3.Bucket.fromBucketName(
        this,
        'ConsultationsBucket',
        'entangle-consultations-prod'
      );
    } else {
      // Create new bucket for dev environment
      this.consultationsBucket = new s3.Bucket(this, 'ConsultationsBucket', {
        bucketName: `${config.projectName}-consultations-${config.stage}`,
        versioned: true,
        encryption: s3.BucketEncryption.S3_MANAGED,
        blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
        cors: [
          {
            allowedOrigins: [
              'http://localhost:3000',
              'https://app.entanglecare.com',
            ],
            allowedMethods: [
              s3.HttpMethods.GET,
              s3.HttpMethods.PUT,
              s3.HttpMethods.POST,
              s3.HttpMethods.DELETE,
            ],
            allowedHeaders: ['*'],
            exposedHeaders: ['ETag'],
            maxAge: 3000,
          },
        ],
        lifecycleRules: [
          {
            id: 'archive-old-consultations',
            enabled: true,
            transitions: [
              {
                storageClass: s3.StorageClass.INFREQUENT_ACCESS,
                transitionAfter: cdk.Duration.days(30),
              },
              {
                storageClass: s3.StorageClass.GLACIER,
                transitionAfter: cdk.Duration.days(90),
              },
            ],
            expiration: cdk.Duration.days(365),
          },
        ],
        removalPolicy: config.stage === 'prod' ? cdk.RemovalPolicy.RETAIN : cdk.RemovalPolicy.DESTROY,
        autoDeleteObjects: config.stage !== 'prod',
      });
    }

    // Outputs
    new cdk.CfnOutput(this, 'ConsultationsBucketName', {
      value: this.consultationsBucket.bucketName,
      description: 'S3 bucket name for consultations',
      exportName: `${config.projectName}-${config.stage}-ConsultationsBucketName`,
    });

    new cdk.CfnOutput(this, 'ConsultationsBucketArn', {
      value: this.consultationsBucket.bucketArn,
      description: 'S3 bucket ARN for consultations',
      exportName: `${config.projectName}-${config.stage}-ConsultationsBucketArn`,
    });

    // Tags
    cdk.Tags.of(this).add('Stack', 'StorageStack');
    Object.entries(config.tags).forEach(([key, value]) => {
      cdk.Tags.of(this).add(key, value);
    });
  }
}
