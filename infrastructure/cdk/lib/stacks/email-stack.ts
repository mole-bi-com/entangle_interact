import * as cdk from 'aws-cdk-lib';
import * as ses from 'aws-cdk-lib/aws-ses';
import * as iam from 'aws-cdk-lib/aws-iam';
import { Construct } from 'constructs';
import { EnvironmentConfig } from '../config/environment';

export interface EmailStackProps extends cdk.StackProps {
  config: EnvironmentConfig;
}

export class EmailStack extends cdk.Stack {
  // Domain identity commented out - already exists
  // public readonly domainIdentity: ses.CfnEmailIdentity;
  public readonly configurationSet: ses.CfnConfigurationSet;
  public readonly sendEmailPolicy: iam.ManagedPolicy;

  constructor(scope: Construct, id: string, props: EmailStackProps) {
    super(scope, id, props);

    const { config } = props;

    // SES Domain Identity (already exists - skip creation)
    // NOTE: Domain and email identities already exist in AWS SES
    // Do not create to avoid "AlreadyExists" error
    // this.domainIdentity = new ses.CfnEmailIdentity(this, 'DomainIdentity', {
    //   emailIdentity: config.domainName,
    //   dkimSigningAttributes: {
    //     nextSigningKeyLength: 'RSA_2048_BIT',
    //   },
    // });

    // SES Email Identity (no-reply@entanglecare.com - already exists)
    // new ses.CfnEmailIdentity(this, 'NoReplyEmailIdentity', {
    //   emailIdentity: config.fromEmail,
    // });

    // SES Configuration Set
    this.configurationSet = new ses.CfnConfigurationSet(this, 'ConfigurationSet', {
      name: `${config.projectName}-${config.stage}`,
      deliveryOptions: {
        tlsPolicy: 'REQUIRE',
      },
      reputationOptions: {
        reputationMetricsEnabled: true,
      },
    });

    // CloudWatch Event Destination for SES
    const eventDestination = new ses.CfnConfigurationSetEventDestination(this, 'CloudWatchEventDestination', {
      configurationSetName: this.configurationSet.name!,
      eventDestination: {
        name: 'cloudwatch-destination',
        enabled: true,
        matchingEventTypes: ['send', 'reject', 'bounce', 'complaint', 'delivery', 'open', 'click'],
        cloudWatchDestination: {
          dimensionConfigurations: [
            {
              dimensionName: 'ses:configuration-set',
              dimensionValueSource: 'messageTag',
              defaultDimensionValue: 'default',
            },
          ],
        },
      },
    });

    // Explicit dependency: EventDestination must be created after ConfigurationSet
    eventDestination.addDependency(this.configurationSet);

    // IAM Policy for SES Send Email
    this.sendEmailPolicy = new iam.ManagedPolicy(this, 'SendEmailPolicy', {
      managedPolicyName: `${config.projectName}-ses-send-email-${config.stage}`,
      description: 'Allow sending emails via SES',
      statements: [
        new iam.PolicyStatement({
          effect: iam.Effect.ALLOW,
          actions: ['ses:SendEmail', 'ses:SendRawEmail'],
          resources: ['*'],
          conditions: {
            StringEquals: {
              'ses:FromAddress': config.fromEmail,
            },
          },
        }),
      ],
    });

    // Outputs
    new cdk.CfnOutput(this, 'DomainIdentityName', {
      value: config.domainName,
      description: 'SES domain identity name',
    });

    new cdk.CfnOutput(this, 'ConfigurationSetName', {
      value: this.configurationSet.name!,
      description: 'SES configuration set name',
      exportName: `${config.projectName}-${config.stage}-SESConfigSetName`,
    });

    new cdk.CfnOutput(this, 'SendEmailPolicyArn', {
      value: this.sendEmailPolicy.managedPolicyArn,
      description: 'ARN of the SES send email policy',
      exportName: `${config.projectName}-${config.stage}-SendEmailPolicyArn`,
    });

    new cdk.CfnOutput(this, 'DKIMTokens', {
      value: 'Check AWS Console for DKIM tokens',
      description: 'DKIM CNAME record values for email authentication',
    });

    // Tags
    cdk.Tags.of(this).add('Stack', 'EmailStack');
    Object.entries(config.tags).forEach(([key, value]) => {
      cdk.Tags.of(this).add(key, value);
    });
  }
}
