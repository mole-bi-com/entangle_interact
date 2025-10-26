#!/bin/bash
# AWS 리소스 정리 - Step 1: 낮은 위험 리소스 삭제
# 작성일: 2025-10-25
# 실행 전 확인: 이 스크립트는 낮은 위험 리소스만 삭제합니다.

set -e  # 에러 발생 시 중단

REGION="ap-northeast-2"
DATE=$(date +%Y%m%d-%H%M%S)
LOG_FILE="cleanup-step1-${DATE}.log"

echo "======================================================================"
echo "  AWS 리소스 정리 - Step 1: 낮은 위험 리소스 삭제"
echo "======================================================================"
echo ""
echo "⚠️  주의: 이 스크립트는 다음 리소스를 삭제합니다:"
echo "  1. API Gateway: entangle-api-dev (kz4wkjck2l)"
echo "  2. Cognito Pool: entangle-prod-users (ap-northeast-2_SHiDTc9pv)"
echo "  3. CDK PROD Stacks (4개)"
echo ""
echo "로그 파일: $LOG_FILE"
echo ""

# 사용자 확인
read -p "계속하시겠습니까? (yes/no): " confirm
if [ "$confirm" != "yes" ]; then
    echo "취소되었습니다."
    exit 0
fi

exec > >(tee -a "$LOG_FILE") 2>&1

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "1. API Gateway 삭제: entangle-api-dev (kz4wkjck2l)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

echo "현재 상태 확인..."
aws apigateway get-rest-api \
    --rest-api-id kz4wkjck2l \
    --region $REGION 2>/dev/null || echo "API Gateway가 이미 삭제되었거나 존재하지 않습니다."

echo ""
read -p "API Gateway (kz4wkjck2l)를 삭제하시겠습니까? (yes/no): " confirm_api
if [ "$confirm_api" = "yes" ]; then
    echo "삭제 중..."
    aws apigateway delete-rest-api \
        --rest-api-id kz4wkjck2l \
        --region $REGION
    echo "✅ API Gateway 삭제 완료"
else
    echo "⏭️  건너뜀"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "2. Cognito User Pool 삭제: entangle-prod-users"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

echo "현재 사용자 수 확인..."
USER_COUNT=$(aws cognito-idp list-users \
    --user-pool-id ap-northeast-2_SHiDTc9pv \
    --region $REGION 2>/dev/null | jq '.Users | length' || echo "0")

echo "사용자 수: $USER_COUNT"

if [ "$USER_COUNT" -gt 0 ]; then
    echo "⚠️  경고: 사용자가 ${USER_COUNT}명 있습니다!"
    echo "⚠️  이 Pool을 삭제하면 안 됩니다!"
    read -p "정말 삭제하시겠습니까? (yes/no): " confirm_cognito
else
    read -p "Cognito Pool (ap-northeast-2_SHiDTc9pv)을 삭제하시겠습니까? (yes/no): " confirm_cognito
fi

if [ "$confirm_cognito" = "yes" ]; then
    echo "삭제 중..."
    aws cognito-idp delete-user-pool \
        --user-pool-id ap-northeast-2_SHiDTc9pv \
        --region $REGION
    echo "✅ Cognito User Pool 삭제 완료"
else
    echo "⏭️  건너뜀"
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "3. CDK PROD Stacks 삭제 (4개)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

CDK_STACKS=(
    "entangle-prod-auth"
    "entangle-prod-database"
    "entangle-prod-storage"
)

for stack in "${CDK_STACKS[@]}"; do
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "Stack: $stack"
    echo ""

    # Stack 상태 확인
    STACK_STATUS=$(aws cloudformation describe-stacks \
        --stack-name $stack \
        --region $REGION 2>/dev/null | jq -r '.Stacks[0].StackStatus' || echo "NOT_FOUND")

    if [ "$STACK_STATUS" = "NOT_FOUND" ]; then
        echo "⏭️  Stack이 존재하지 않습니다. 건너뜀."
        continue
    fi

    echo "Stack 상태: $STACK_STATUS"

    read -p "Stack ${stack}를 삭제하시겠습니까? (yes/no): " confirm_stack

    if [ "$confirm_stack" = "yes" ]; then
        echo "삭제 중... (CDK destroy)"
        cd infrastructure/cdk
        npx cdk destroy $stack --force || echo "⚠️  CDK destroy 실패. CloudFormation으로 재시도..."

        # CDK 실패 시 CloudFormation으로 직접 삭제
        aws cloudformation delete-stack \
            --stack-name $stack \
            --region $REGION 2>/dev/null || echo "이미 삭제 진행 중이거나 실패"

        echo "✅ Stack 삭제 시작됨 (비동기)"
        cd ../..
    else
        echo "⏭️  건너뜀"
    fi
    echo ""
done

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "⚠️  entangle-prod-email Stack 검토"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""
echo "entangle-prod-email Stack은 SES 설정을 포함합니다."
echo "이메일 발송 기능이 필요한지 확인 후 수동으로 삭제하세요."
echo ""
echo "수동 삭제 명령어:"
echo "  cd infrastructure/cdk"
echo "  npx cdk destroy entangle-prod-email --force"
echo ""

echo ""
echo "======================================================================"
echo "  Step 1 완료!"
echo "======================================================================"
echo ""
echo "다음 단계:"
echo "  1. 프로덕션 앱 정상 작동 확인"
echo "  2. CloudFormation 콘솔에서 Stack 삭제 완료 확인"
echo "  3. 데이터 마이그레이션 진행 (Step 2 전에 필수)"
echo ""
echo "로그 파일: $LOG_FILE"
echo ""
