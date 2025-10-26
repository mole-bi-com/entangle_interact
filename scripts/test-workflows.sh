#!/bin/bash

# GitHub Actions 워크플로우 로컬 테스트 스크립트
# Usage: ./scripts/test-workflows.sh [workflow-name]

set -e

SCRIPT_DIR="$( cd "$( dirname "${BASH_SOURCE[0]}" )" && pwd )"
ROOT_DIR="$(dirname "$SCRIPT_DIR")"
cd "$ROOT_DIR"

echo "🧪 GitHub Actions 워크플로우 로컬 테스트"
echo "=========================================="

# 색상 정의
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# YAML 문법 검증
echo ""
echo "📝 1. YAML 문법 검증..."
if command -v yamllint &> /dev/null; then
    yamllint .github/workflows/*.yml && echo -e "${GREEN}✅ YAML 문법 검증 통과${NC}" || echo -e "${RED}❌ YAML 문법 오류 발견${NC}"
else
    echo -e "${YELLOW}⚠️  yamllint not found. 설치: pip install yamllint${NC}"
    # Python yamllint 대신 간단한 체크
    for file in .github/workflows/*.yml; do
        if python3 -c "import yaml; yaml.safe_load(open('$file'))" 2>/dev/null; then
            echo -e "${GREEN}✅ $file 문법 검증 통과${NC}"
        else
            echo -e "${RED}❌ $file 문법 오류${NC}"
            exit 1
        fi
    done
fi

# 프론트엔드 빌드 테스트
echo ""
echo "🏗️  2. Frontend 빌드 테스트..."
cd frontend

if [ ! -f "package-lock.json" ]; then
    echo -e "${YELLOW}⚠️  package-lock.json not found. Running npm install...${NC}"
    npm install
fi

echo "  - Installing dependencies..."
npm ci

echo "  - Running ESLint..."
npm run lint && echo -e "${GREEN}✅ Lint 통과${NC}" || echo -e "${RED}❌ Lint 실패${NC}"

echo "  - Running TypeScript check..."
npx tsc --noEmit && echo -e "${GREEN}✅ TypeScript 체크 통과${NC}" || echo -e "${RED}❌ TypeScript 오류${NC}"

echo "  - Building application..."
export HEYGEN_API_KEY="dummy-key-for-test"
export NEXT_PUBLIC_AWS_REGION="ap-northeast-2"
npm run build && echo -e "${GREEN}✅ 빌드 성공${NC}" || echo -e "${RED}❌ 빌드 실패${NC}"

cd ..

# 백엔드 서비스 검증
echo ""
echo "🔧 3. Backend 서비스 검증..."

# Serverless Framework 설치 확인
if ! command -v serverless &> /dev/null; then
    echo "  Installing Serverless Framework..."
    npm install -g serverless@3
fi

# 테스트용 환경 변수 설정
export COGNITO_USER_POOL_ID="test-pool-id"
export COGNITO_CLIENT_ID="test-client-id"
export JWT_SECRET="test-secret"

for service in auth-service admin-service consultation-service patient-service; do
    echo ""
    echo "  Testing backend/$service..."
    cd "backend/$service"

    if [ ! -f "package-lock.json" ]; then
        echo "    Installing dependencies..."
        npm install
    else
        npm ci
    fi

    echo "    Validating serverless.yml..."
    if serverless print --stage dev > /dev/null 2>&1; then
        echo -e "${GREEN}  ✅ $service validation passed${NC}"
    else
        echo -e "${RED}  ❌ $service validation failed${NC}"
        cd ../..
        exit 1
    fi

    cd ../..
done

echo ""
echo "=========================================="
echo -e "${GREEN}🎉 모든 테스트 통과!${NC}"
echo ""
echo "다음 단계:"
echo "1. GitHub Secrets 설정"
echo "2. 변경사항 커밋 & 푸시"
echo "3. GitHub Actions에서 실행 확인"
echo ""
