/**
 * Data Migration: Backfill assigned_doctor_id for existing patients
 *
 * This script adds the assigned_doctor_id field to existing patient records
 * that were created before the fix. The assigned_doctor_id is required for
 * the AssignedDoctorIndex GSI to work correctly.
 *
 * Run this script ONCE after backend deployment to fix existing patient records.
 *
 * Usage:
 *   cd /Users/swoosh/Desktop/code\ project/entangle_interactive/scripts
 *   node migrate-backfill-assigned-doctor-id.js
 *
 * Requirements:
 *   - AWS credentials configured (AWS_PROFILE or default credentials)
 *   - @aws-sdk/client-dynamodb and @aws-sdk/lib-dynamodb installed
 *
 * Safety:
 *   - Read-only scan first to show affected records
 *   - Requires confirmation before updating
 *   - Updates only records missing assigned_doctor_id
 *   - Does not modify other fields
 */

const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const { DynamoDBDocumentClient, ScanCommand, UpdateCommand } = require('@aws-sdk/lib-dynamodb');
const readline = require('readline');

// Configuration
const REGION = 'ap-northeast-2';
const TABLE_NAME = 'entangle-patients-dev';
const DRY_RUN = process.argv.includes('--dry-run');

// Initialize DynamoDB client
const client = new DynamoDBClient({ region: REGION });
const dynamodb = DynamoDBDocumentClient.from(client);

// CLI interface for confirmation
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function askQuestion(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

/**
 * Scan DynamoDB for patients missing assigned_doctor_id
 */
async function findPatientsNeedingMigration() {
  console.log('\n📊 Scanning for patients missing assigned_doctor_id...\n');

  const scanParams = {
    TableName: TABLE_NAME,
    FilterExpression: 'attribute_exists(primary_doctor) AND attribute_not_exists(assigned_doctor_id)',
  };

  try {
    const scanResult = await dynamodb.send(new ScanCommand(scanParams));
    return scanResult.Items || [];
  } catch (error) {
    console.error('❌ Scan failed:', error.message);
    throw error;
  }
}

/**
 * Update a single patient record
 */
async function updatePatientRecord(patientNumber, primaryDoctor) {
  const updateParams = {
    TableName: TABLE_NAME,
    Key: { patient_number: patientNumber },
    UpdateExpression: 'SET assigned_doctor_id = :doctorId, updated_at = :timestamp',
    ExpressionAttributeValues: {
      ':doctorId': primaryDoctor,
      ':timestamp': new Date().toISOString(),
    },
    ReturnValues: 'ALL_NEW',
  };

  const result = await dynamodb.send(new UpdateCommand(updateParams));
  return result.Attributes;
}

/**
 * Display patient information
 */
function displayPatientInfo(patients) {
  console.log('┌────────────────────────────────────────────────────────────────────┐');
  console.log('│  Patient Number       │  Patient Name    │  Primary Doctor       │');
  console.log('├────────────────────────────────────────────────────────────────────┤');

  patients.forEach(patient => {
    const patientNumber = (patient.patient_number || '').padEnd(20);
    const patientName = (patient.patient_name || 'Unknown').padEnd(16);
    const primaryDoctor = (patient.primary_doctor || 'None').substring(0, 20).padEnd(20);
    console.log(`│  ${patientNumber} │  ${patientName} │  ${primaryDoctor} │`);
  });

  console.log('└────────────────────────────────────────────────────────────────────┘\n');
}

/**
 * Main migration function
 */
async function runMigration() {
  console.log('═══════════════════════════════════════════════════════════════════');
  console.log('  Patient Data Migration: Backfill assigned_doctor_id');
  console.log('═══════════════════════════════════════════════════════════════════\n');
  console.log(`  Region: ${REGION}`);
  console.log(`  Table: ${TABLE_NAME}`);
  console.log(`  Mode: ${DRY_RUN ? 'DRY RUN (no changes)' : 'PRODUCTION (will update records)'}`);
  console.log('');

  try {
    // Step 1: Find patients needing migration
    const patients = await findPatientsNeedingMigration();

    if (patients.length === 0) {
      console.log('✅ No patients need migration. All records are up to date.\n');
      rl.close();
      return;
    }

    console.log(`Found ${patients.length} patient(s) needing migration:\n`);
    displayPatientInfo(patients);

    // Step 2: Confirm migration
    if (DRY_RUN) {
      console.log('ℹ️  DRY RUN MODE: No changes will be made.\n');
      console.log('To run actual migration, execute without --dry-run flag:\n');
      console.log('  node migrate-backfill-assigned-doctor-id.js\n');
      rl.close();
      return;
    }

    const answer = await askQuestion(`⚠️  Proceed with updating ${patients.length} patient record(s)? (yes/no): `);

    if (answer.toLowerCase() !== 'yes') {
      console.log('\n❌ Migration cancelled by user.\n');
      rl.close();
      return;
    }

    // Step 3: Update patients
    console.log('\n📝 Starting migration...\n');

    let successCount = 0;
    let errorCount = 0;
    const errors = [];

    for (const patient of patients) {
      try {
        const updatedPatient = await updatePatientRecord(
          patient.patient_number,
          patient.primary_doctor
        );

        console.log(`✓ Updated patient ${patient.patient_number}`);
        console.log(`  - Patient Name: ${patient.patient_name}`);
        console.log(`  - assigned_doctor_id: ${updatedPatient.assigned_doctor_id}`);
        console.log(`  - Updated At: ${updatedPatient.updated_at}\n`);

        successCount++;
      } catch (error) {
        console.error(`✗ Failed to update patient ${patient.patient_number}`);
        console.error(`  Error: ${error.message}\n`);
        errorCount++;
        errors.push({
          patientNumber: patient.patient_number,
          error: error.message
        });
      }
    }

    // Step 4: Display summary
    console.log('═══════════════════════════════════════════════════════════════════');
    console.log('  Migration Summary');
    console.log('═══════════════════════════════════════════════════════════════════\n');
    console.log(`  Total Patients: ${patients.length}`);
    console.log(`  ✓ Success: ${successCount} patients`);
    console.log(`  ✗ Errors: ${errorCount} patients\n`);

    if (errors.length > 0) {
      console.log('Failed records:');
      errors.forEach(({ patientNumber, error }) => {
        console.log(`  - ${patientNumber}: ${error}`);
      });
      console.log('');
    }

    if (successCount === patients.length) {
      console.log('✅ Migration completed successfully!\n');
      console.log('Next steps:');
      console.log('  1. Verify doctor patient list now shows all patients');
      console.log('  2. Test patient registration to ensure new patients appear');
      console.log('  3. Check DynamoDB console to verify assigned_doctor_id field\n');
    } else {
      console.log('⚠️  Migration completed with errors.\n');
      console.log('Please review error messages above and retry failed records.\n');
    }

  } catch (error) {
    console.error('\n❌ Migration failed with error:', error.message);
    console.error('\nStack trace:');
    console.error(error.stack);
    process.exit(1);
  } finally {
    rl.close();
  }
}

// Execute migration
console.log('');
runMigration().catch(error => {
  console.error('Unhandled error:', error);
  rl.close();
  process.exit(1);
});
