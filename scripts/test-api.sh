#!/bin/bash

# MedSync AI - API Testing Script
# Tests all endpoints with sample data

set -e

# Configuration
BASE_URL="${BASE_URL:-http://localhost:8080}"
TOKEN="${FIREBASE_TOKEN:-test-token}"

echo "🧪 MedSync AI - API Testing"
echo "============================"
echo "Base URL: $BASE_URL"
echo ""

# Colors for output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test counter
TESTS_RUN=0
TESTS_PASSED=0
TESTS_FAILED=0

# Test function
test_endpoint() {
    local name="$1"
    local method="$2"
    local endpoint="$3"
    local data="$4"
    local expected_code="${5:-200}"
    
    TESTS_RUN=$((TESTS_RUN + 1))
    echo -n "Testing: $name ... "
    
    if [ "$method" = "GET" ]; then
        response=$(curl -s -w "\n%{http_code}" "$BASE_URL$endpoint" \
            -H "Authorization: Bearer $TOKEN")
    else
        response=$(curl -s -w "\n%{http_code}" -X "$method" "$BASE_URL$endpoint" \
            -H "Authorization: Bearer $TOKEN" \
            -H "Content-Type: application/json" \
            -d "$data")
    fi
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    if [ "$http_code" = "$expected_code" ]; then
        echo -e "${GREEN}✓ PASSED${NC} (HTTP $http_code)"
        TESTS_PASSED=$((TESTS_PASSED + 1))
        echo "$body" | jq '.' 2>/dev/null || echo "$body"
    else
        echo -e "${RED}✗ FAILED${NC} (Expected: $expected_code, Got: $http_code)"
        TESTS_FAILED=$((TESTS_FAILED + 1))
        echo "$body"
    fi
    echo ""
}

# 1. Health Check
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "1. Health & Status Tests"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
test_endpoint "Health Check" "GET" "/health"

test_endpoint "Orchestrator Status" "GET" "/api/orchestrator/status"

test_endpoint "Get Agents" "GET" "/api/orchestrator/agents"

test_endpoint "Get Workflows" "GET" "/api/orchestrator/workflows"

# 2. Retrieval Tests
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "2. Retrieval Agent Tests"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
test_endpoint "Query Medical History" "POST" "/api/retrieve" '{
  "patientId": "test-patient-123",
  "query": "What is the patient'\''s diabetes history?",
  "conversationHistory": []
}'

test_endpoint "Query with Missing Patient ID" "POST" "/api/retrieve" '{
  "query": "Show lab results"
}' 400

# 3. Diet Substitution Tests
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "3. Diet Substitution Agent Tests"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
test_endpoint "Diet Substitution" "POST" "/api/diet/substitute" '{
  "patientId": "test-patient-123",
  "originalPlan": "Quinoa salad with avocado and chia seeds",
  "constraints": {
    "unavailable": ["quinoa", "avocado"],
    "budget": "low",
    "preferences": ["vegetarian"]
  }
}'

test_endpoint "Diet with Missing Plan" "POST" "/api/diet/substitute" '{
  "patientId": "test-patient-123"
}' 400

# 4. Error Handling Tests
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "4. Error Handling Tests"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
test_endpoint "Invalid Endpoint" "GET" "/api/invalid" 404

test_endpoint "Unauthorized Access" "GET" "/api/orchestrator/status" 401

# Summary
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Test Summary"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Total Tests: $TESTS_RUN"
echo -e "${GREEN}Passed: $TESTS_PASSED${NC}"
if [ $TESTS_FAILED -gt 0 ]; then
    echo -e "${RED}Failed: $TESTS_FAILED${NC}"
    exit 1
else
    echo -e "${GREEN}All tests passed!${NC}"
fi
