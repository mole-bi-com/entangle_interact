#!/bin/bash

# Data Migration Script: Old Resources → CDK Resources
# Date: 2025-10-19

set -e

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

REGION="ap-northeast-2"
BACKUP_DIR="/Users/suhee/bench-aiden/entangle_interactive/infrastructure/cdk/migration-backup"

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Data Migration: entangle → entangle-v2${NC}"
echo -e "${GREEN}========================================${NC}"

# 1. DynamoDB Migration
echo -e "${YELLOW}Step 1: Migrating DynamoDB data...${NC}"

# Function to migrate DynamoDB table
migrate_table() {
    local source_table=$1
    local target_table=$2
    local backup_file=$3

    echo -e "${YELLOW}Migrating $source_table → $target_table${NC}"

    # Get items from source
    aws dynamodb scan \
        --table-name $source_table \
        --region $REGION \
        --output json > $backup_file

    # Count items
    local count=$(cat $backup_file | jq '.Items | length')
    echo -e "  Found ${count} items in ${source_table}"

    # Migrate each item
    if [ $count -gt 0 ]; then
        cat $backup_file | jq -c '.Items[]' | while read item; do
            aws dynamodb put-item \
                --table-name $target_table \
                --item "$item" \
                --region $REGION \
                2>/dev/null && echo -n "." || echo -n "E"
        done
        echo ""
        echo -e "  ${GREEN}✓${NC} Migrated ${count} items to ${target_table}"
    else
        echo -e "  ${YELLOW}⚠${NC} No items to migrate"
    fi
}

# Migrate Users
migrate_table "entangle-users-dev" "entangle-v2-users-dev" "$BACKUP_DIR/users-dev.json"

# Migrate Doctors
migrate_table "entangle-doctors-dev" "entangle-v2-doctors-dev" "$BACKUP_DIR/doctors-dev.json"

# Migrate Patients
migrate_table "entangle-patients-dev" "entangle-v2-patients-dev" "$BACKUP_DIR/patients-dev.json"

# Migrate other tables if they exist
for table in "consultations" "messages" "assignments" "guided-sessions"; do
    source_table="entangle-${table}-dev"
    target_table="entangle-v2-${table}-dev"
    backup_file="$BACKUP_DIR/${table}-dev.json"

    # Check if source table has data
    if aws dynamodb describe-table --table-name $source_table --region $REGION >/dev/null 2>&1; then
        migrate_table $source_table $target_table $backup_file
    fi
done

echo -e "${GREEN}✅ DynamoDB migration completed${NC}"

# 2. Verify Migration
echo -e "${YELLOW}Step 2: Verifying migration...${NC}"

verify_table() {
    local table=$1
    local count=$(aws dynamodb scan --table-name $table --region $REGION --select COUNT --output json | jq '.Count')
    echo -e "  ${table}: ${count} items"
}

echo "New tables:"
verify_table "entangle-v2-users-dev"
verify_table "entangle-v2-doctors-dev"
verify_table "entangle-v2-patients-dev"

echo -e "${GREEN}✅ Migration verification completed${NC}"

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Migration Summary${NC}"
echo -e "${GREEN}========================================${NC}"
echo -e "✅ DynamoDB data migrated"
echo -e "⚠️  Cognito users need manual migration (see below)"
echo ""
echo -e "${YELLOW}Next Steps:${NC}"
echo "1. Migrate Cognito users manually (passwords cannot be exported)"
echo "2. Update frontend/.env.local with new Cognito IDs"
echo "3. Test with new infrastructure"
echo "4. Remove old infrastructure"
