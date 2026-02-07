#!/bin/bash

echo "🧪 Testing Competition Registration Email Flow"
echo "=============================================="

# Get auth token (you'll need to replace this with a real token)
# For now, let's test the registration endpoint structure

echo ""
echo "1. Testing registration endpoint structure..."
curl -X GET http://localhost:5000/api/registrations \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -H "Content-Type: application/json" \
  2>&1 | head -20

echo ""
echo "2. Check if backend is receiving requests..."
curl -X GET http://localhost:5000/api/health \
  -H "Content-Type: application/json"

echo ""
echo ""
echo "✅ To test email notifications:"
echo "1. Register for a competition from the frontend"
echo "2. Check the backend terminal for email logs"
echo "3. Approve the registration from admin panel"
echo "4. Check backend logs again"
