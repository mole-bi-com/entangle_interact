#!/bin/bash
# DynamoDB 데이터 백업 스크립트
# 작성일: 2025-10-25
# 목적: entangle-v2-*-dev 테이블의 모든 데이터 백업

set -e  # 에러 발생 시 중단

REGION="ap-northeast-2"
DATE=$(date +%Y%m%d-%H%M%S)
BACKUP_DIR="backups/dynamodb-${DATE}"

echo "======================================================================"
echo "  DynamoDB 데이터 백업"
echo "======================================================================"
echo ""
echo "백업 디렉토리: $BACKUP_DIR"
echo "리전: $REGION"
echo ""

# 백업 디렉토리 생성
mkdir -p "$BACKUP_DIR"

# 백업할 테이블 목록
TABLES=(
    "entangle-v2-users-dev"
    "entangle-v2-patients-dev"
    "entangle-v2-doctors-dev"
    "entangle-v2-consultations-dev"
    "entangle-v2-guided-sessions-dev"
    "entangle-v2-messages-dev"
    "entangle-v2-assignments-dev"
    "entangle-v2-email-verification-tokens-dev"
)

echo "백업할 테이블 (${#TABLES[@]}개):"
for table in "${TABLES[@]}"; do
    echo "  - $table"
done
echo ""

read -p "백업을 시작하시겠습니까? (yes/no): " confirm
if [ "$confirm" != "yes" ]; then
    echo "취소되었습니다."
    exit 0
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "백업 시작..."
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

SUCCESS_COUNT=0
FAIL_COUNT=0
TOTAL_ITEMS=0

for table in "${TABLES[@]}"; do
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "테이블: $table"
    echo ""

    # 테이블 존재 확인
    if ! aws dynamodb describe-table \
        --table-name "$table" \
        --region $REGION &>/dev/null; then
        echo "⚠️  테이블이 존재하지 않습니다. 건너뜀."
        ((FAIL_COUNT++))
        continue
    fi

    # 아이템 수 확인
    ITEM_COUNT=$(aws dynamodb describe-table \
        --table-name "$table" \
        --region $REGION | jq -r '.Table.ItemCount')

    echo "아이템 수: $ITEM_COUNT"

    if [ "$ITEM_COUNT" = "0" ]; then
        echo "테이블이 비어있습니다. 빈 파일로 저장합니다."
        echo "[]" > "${BACKUP_DIR}/${table}.json"
        ((SUCCESS_COUNT++))
        continue
    fi

    # 데이터 백업
    echo "백업 중..."
    BACKUP_FILE="${BACKUP_DIR}/${table}.json"

    if aws dynamodb scan \
        --table-name "$table" \
        --region $REGION \
        --output json > "$BACKUP_FILE"; then

        BACKUP_ITEMS=$(jq '.Items | length' "$BACKUP_FILE")
        echo "✅ 백업 완료: $BACKUP_ITEMS items"
        ((SUCCESS_COUNT++))
        ((TOTAL_ITEMS += BACKUP_ITEMS))

        # 파일 크기 표시
        FILE_SIZE=$(du -h "$BACKUP_FILE" | cut -f1)
        echo "파일 크기: $FILE_SIZE"
    else
        echo "❌ 백업 실패"
        ((FAIL_COUNT++))
    fi

    echo ""
done

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "백업 완료!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "결과:"
echo "  - 성공: $SUCCESS_COUNT 테이블"
echo "  - 실패: $FAIL_COUNT 테이블"
echo "  - 총 아이템: $TOTAL_ITEMS 개"
echo ""
echo "백업 디렉토리: $BACKUP_DIR"
echo ""

# 백업 검증
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "백업 파일 목록:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
ls -lh "$BACKUP_DIR"
echo ""

# 중요 테이블 확인
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "중요 데이터 검증:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

if [ -f "${BACKUP_DIR}/entangle-v2-users-dev.json" ]; then
    USERS=$(jq '.Items | length' "${BACKUP_DIR}/entangle-v2-users-dev.json")
    echo "✅ Users: $USERS items"
else
    echo "❌ Users 백업 파일 없음"
fi

if [ -f "${BACKUP_DIR}/entangle-v2-patients-dev.json" ]; then
    PATIENTS=$(jq '.Items | length' "${BACKUP_DIR}/entangle-v2-patients-dev.json")
    echo "✅ Patients: $PATIENTS items"
else
    echo "❌ Patients 백업 파일 없음"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "다음 단계:"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "1. 백업 파일 확인:"
echo "   cd $BACKUP_DIR"
echo "   jq '.Items | length' entangle-v2-users-dev.json"
echo "   jq '.Items | length' entangle-v2-patients-dev.json"
echo ""
echo "2. 백업 압축 (선택):"
echo "   tar -czf dynamodb-backup-${DATE}.tar.gz $BACKUP_DIR"
echo ""
echo "3. 안전한 장소에 복사:"
echo "   - 외부 스토리지"
echo "   - S3 bucket"
echo "   - 다른 서버"
echo ""
echo "4. 데이터 마이그레이션 스크립트 작성"
echo ""
