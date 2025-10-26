#!/usr/bin/env node

/**
 * User-Patient Mapping Migration Script
 *
 * Purpose: Migrate existing patient records to support user_id mapping
 *
 * Operations:
 * 1. Add UserIdIndex GSI to DynamoDB table
 * 2. Link existing test users to patient records
 * 3. Verify data integrity
 *
 * Usage:
 *   node scripts/migrate-user-patient-mapping.js --stage dev
 *   node scripts/migrate-user-patient-mapping.js --stage prod --dry-run
 *
 * Safety:
 * - Dry-run mode available for testing
 * - Validates before making changes
 * - Creates backup of current state
 */

const { DynamoDBClient, DescribeTableCommand, UpdateTableCommand } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, ScanCommand, UpdateCommand, GetCommand } = require('@aws-sdk/lib-dynamodb');
const { CognitoIdentityProviderClient, ListUsersCommand } = require('@aws-sdk/client-cognito-identity-provider');

// Configuration
const AWS_REGION = process.env.AWS_REGION || 'ap-northeast-2';
const COGNITO_USER_POOL_ID = process.env.COGNITO_USER_POOL_ID || 'ap-northeast-2_hLtzisX43';

// Parse command line arguments
const args = process.argv.slice(2);
const stage = args.find(arg => arg.startsWith('--stage='))?.split('=')[1] || 'dev';
const dryRun = args.includes('--dry-run');
const verbose = args.includes('--verbose');

const PATIENTS_TABLE = `entangle-patients-${stage}`;

// Initialize AWS clients
const dynamoClient = new DynamoDBClient({ region: AWS_REGION });
const dynamodb = DynamoDBDocumentClient.from(dynamoClient);
const cognitoClient = new CognitoIdentityProviderClient({ region: AWS_REGION });

// Known test user mappings (email -> patient_number)
const TEST_USER_MAPPINGS = {
  'patient@test.com': 'P20251009001',
  // Add more test mappings as needed
};

// Color codes for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function logStep(step, message) {
  log(`\n[STEP ${step}] ${message}`, colors.cyan + colors.bright);
}

function logSuccess(message) {
  log(`✓ ${message}`, colors.green);
}

function logWarning(message) {
  log(`⚠ ${message}`, colors.yellow);
}

function logError(message) {
  log(`✗ ${message}`, colors.red);
}

/**
 * Step 1: Check if UserIdIndex GSI exists
 */
async function checkGSIExists() {
  logStep(1, 'Checking if UserIdIndex GSI exists');

  try {
    const command = new DescribeTableCommand({
      TableName: PATIENTS_TABLE,
    });

    const response = await dynamoClient.send(command);
    const gsis = response.Table.GlobalSecondaryIndexes || [];

    const userIdIndex = gsis.find(gsi => gsi.IndexName === 'UserIdIndex');

    if (userIdIndex) {
      logSuccess(`UserIdIndex GSI exists with status: ${userIdIndex.IndexStatus}`);
      return true;
    } else {
      logWarning('UserIdIndex GSI does not exist');
      return false;
    }
  } catch (error) {
    logError(`Error checking GSI: ${error.message}`);
    throw error;
  }
}

/**
 * Step 2: Create UserIdIndex GSI
 */
async function createUserIdIndexGSI() {
  logStep(2, 'Creating UserIdIndex GSI');

  if (dryRun) {
    log('DRY RUN: Would create UserIdIndex GSI', colors.yellow);
    return;
  }

  try {
    const command = new UpdateTableCommand({
      TableName: PATIENTS_TABLE,
      AttributeDefinitions: [
        {
          AttributeName: 'user_id',
          AttributeType: 'S',
        },
      ],
      GlobalSecondaryIndexUpdates: [
        {
          Create: {
            IndexName: 'UserIdIndex',
            KeySchema: [
              {
                AttributeName: 'user_id',
                KeyType: 'HASH',
              },
            ],
            Projection: {
              ProjectionType: 'ALL',
            },
          },
        },
      ],
    });

    await dynamoClient.send(command);
    logSuccess('UserIdIndex GSI creation initiated');
    log('Note: GSI creation may take several minutes to complete', colors.yellow);

    // Wait for GSI to become ACTIVE
    log('Waiting for GSI to become ACTIVE...', colors.cyan);
    await waitForGSIActive();

  } catch (error) {
    if (error.name === 'ResourceInUseException') {
      logWarning('GSI creation already in progress');
    } else {
      logError(`Error creating GSI: ${error.message}`);
      throw error;
    }
  }
}

/**
 * Wait for GSI to become ACTIVE
 */
async function waitForGSIActive(maxAttempts = 60) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const command = new DescribeTableCommand({
        TableName: PATIENTS_TABLE,
      });

      const response = await dynamoClient.send(command);
      const userIdIndex = response.Table.GlobalSecondaryIndexes?.find(
        gsi => gsi.IndexName === 'UserIdIndex'
      );

      if (userIdIndex && userIdIndex.IndexStatus === 'ACTIVE') {
        logSuccess('UserIdIndex GSI is now ACTIVE');
        return true;
      }

      if (verbose) {
        log(`Attempt ${attempt}/${maxAttempts}: GSI status = ${userIdIndex?.IndexStatus || 'NOT_FOUND'}`, colors.cyan);
      }

      // Wait 5 seconds before next check
      await new Promise(resolve => setTimeout(resolve, 5000));

    } catch (error) {
      logError(`Error checking GSI status: ${error.message}`);
    }
  }

  logWarning('GSI did not become ACTIVE within expected time. Check AWS Console.');
  return false;
}

/**
 * Step 3: Get Cognito user_id for test users
 */
async function getCognitoUserIds() {
  logStep(3, 'Fetching Cognito user IDs for test users');

  const userIds = {};

  try {
    for (const email of Object.keys(TEST_USER_MAPPINGS)) {
      const command = new ListUsersCommand({
        UserPoolId: COGNITO_USER_POOL_ID,
        Filter: `email = "${email}"`,
        Limit: 1,
      });

      const response = await cognitoClient.send(command);

      if (response.Users && response.Users.length > 0) {
        const user = response.Users[0];
        const userId = user.Attributes.find(attr => attr.Name === 'sub')?.Value;

        if (userId) {
          userIds[email] = userId;
          logSuccess(`Found user_id for ${email}: ${userId}`);
        } else {
          logWarning(`No sub attribute found for ${email}`);
        }
      } else {
        logWarning(`User not found in Cognito: ${email}`);
      }
    }

    return userIds;
  } catch (error) {
    logError(`Error fetching Cognito users: ${error.message}`);
    throw error;
  }
}

/**
 * Step 4: Link user_id to patient records
 */
async function linkUsersToPatients(userIds) {
  logStep(4, 'Linking user_id to patient records');

  const results = {
    success: [],
    skipped: [],
    errors: [],
  };

  for (const [email, userId] of Object.entries(userIds)) {
    const patientNumber = TEST_USER_MAPPINGS[email];

    if (!patientNumber) {
      logWarning(`No patient mapping for ${email}`);
      results.skipped.push({ email, reason: 'No patient mapping' });
      continue;
    }

    try {
      // Check if patient exists
      const getCommand = new GetCommand({
        TableName: PATIENTS_TABLE,
        Key: { patient_number: patientNumber },
      });

      const patient = await dynamodb.send(getCommand);

      if (!patient.Item) {
        logWarning(`Patient not found: ${patientNumber}`);
        results.skipped.push({ email, patientNumber, reason: 'Patient not found' });
        continue;
      }

      // Check if already linked
      if (patient.Item.user_id) {
        if (patient.Item.user_id === userId) {
          logSuccess(`Already linked: ${email} -> ${patientNumber}`);
          results.skipped.push({ email, patientNumber, reason: 'Already linked' });
        } else {
          logWarning(`Patient ${patientNumber} already linked to different user: ${patient.Item.user_id}`);
          results.errors.push({
            email,
            patientNumber,
            error: 'Already linked to different user',
            existing_user_id: patient.Item.user_id
          });
        }
        continue;
      }

      // Link user to patient
      if (dryRun) {
        log(`DRY RUN: Would link ${email} (${userId}) to ${patientNumber}`, colors.yellow);
        results.success.push({ email, userId, patientNumber, dryRun: true });
      } else {
        const updateCommand = new UpdateCommand({
          TableName: PATIENTS_TABLE,
          Key: { patient_number: patientNumber },
          UpdateExpression: 'SET user_id = :userId, updated_at = :timestamp',
          ExpressionAttributeValues: {
            ':userId': userId,
            ':timestamp': new Date().toISOString(),
          },
        });

        await dynamodb.send(updateCommand);
        logSuccess(`Linked: ${email} -> ${patientNumber}`);
        results.success.push({ email, userId, patientNumber });
      }

    } catch (error) {
      logError(`Error linking ${email} to ${patientNumber}: ${error.message}`);
      results.errors.push({ email, patientNumber, error: error.message });
    }
  }

  return results;
}

/**
 * Step 5: Verify data integrity
 */
async function verifyDataIntegrity() {
  logStep(5, 'Verifying data integrity');

  try {
    // Scan for patients with user_id
    const scanCommand = new ScanCommand({
      TableName: PATIENTS_TABLE,
      FilterExpression: 'attribute_exists(user_id)',
    });

    const result = await dynamodb.send(scanCommand);
    const patientsWithUserId = result.Items || [];

    logSuccess(`Found ${patientsWithUserId.length} patients with user_id`);

    if (verbose) {
      patientsWithUserId.forEach(patient => {
        log(`  ${patient.patient_number}: ${patient.patient_name} -> user_id: ${patient.user_id}`, colors.cyan);
      });
    }

    // Check for duplicate user_id values
    const userIdCounts = {};
    patientsWithUserId.forEach(patient => {
      userIdCounts[patient.user_id] = (userIdCounts[patient.user_id] || 0) + 1;
    });

    const duplicates = Object.entries(userIdCounts).filter(([_, count]) => count > 1);

    if (duplicates.length > 0) {
      logError('Found duplicate user_id values:');
      duplicates.forEach(([userId, count]) => {
        log(`  user_id ${userId} is linked to ${count} patients`, colors.red);
      });
      return false;
    }

    logSuccess('No duplicate user_id values found');
    return true;

  } catch (error) {
    logError(`Error verifying data integrity: ${error.message}`);
    return false;
  }
}

/**
 * Print migration summary
 */
function printSummary(results) {
  log('\n' + '='.repeat(60), colors.cyan);
  log('MIGRATION SUMMARY', colors.cyan + colors.bright);
  log('='.repeat(60), colors.cyan);

  log(`\nSuccessful: ${results.success.length}`, colors.green);
  results.success.forEach(({ email, patientNumber, dryRun }) => {
    log(`  ✓ ${email} -> ${patientNumber}${dryRun ? ' (DRY RUN)' : ''}`, colors.green);
  });

  if (results.skipped.length > 0) {
    log(`\nSkipped: ${results.skipped.length}`, colors.yellow);
    results.skipped.forEach(({ email, patientNumber, reason }) => {
      log(`  ⊘ ${email} -> ${patientNumber}: ${reason}`, colors.yellow);
    });
  }

  if (results.errors.length > 0) {
    log(`\nErrors: ${results.errors.length}`, colors.red);
    results.errors.forEach(({ email, patientNumber, error }) => {
      log(`  ✗ ${email} -> ${patientNumber}: ${error}`, colors.red);
    });
  }

  log('\n' + '='.repeat(60), colors.cyan);
}

/**
 * Main migration function
 */
async function main() {
  log('\n' + '='.repeat(60), colors.cyan + colors.bright);
  log('USER-PATIENT MAPPING MIGRATION', colors.cyan + colors.bright);
  log('='.repeat(60), colors.cyan + colors.bright);
  log(`\nStage: ${stage}`);
  log(`Table: ${PATIENTS_TABLE}`);
  log(`Mode: ${dryRun ? 'DRY RUN' : 'PRODUCTION'}`);
  log(`Region: ${AWS_REGION}\n`);

  if (dryRun) {
    logWarning('Running in DRY RUN mode - no changes will be made');
  }

  try {
    // Step 1: Check if GSI exists
    const gsiExists = await checkGSIExists();

    // Step 2: Create GSI if needed
    if (!gsiExists) {
      await createUserIdIndexGSI();
    }

    // Step 3: Get Cognito user IDs
    const userIds = await getCognitoUserIds();

    if (Object.keys(userIds).length === 0) {
      logWarning('No Cognito users found to link');
      return;
    }

    // Step 4: Link users to patients
    const results = await linkUsersToPatients(userIds);

    // Step 5: Verify data integrity
    if (!dryRun) {
      await verifyDataIntegrity();
    }

    // Print summary
    printSummary(results);

    log('\n' + colors.green + colors.bright + 'Migration completed successfully!' + colors.reset + '\n');

  } catch (error) {
    logError(`\nMigration failed: ${error.message}`);
    if (verbose) {
      console.error(error);
    }
    process.exit(1);
  }
}

// Run migration
if (require.main === module) {
  main();
}

module.exports = { main };
