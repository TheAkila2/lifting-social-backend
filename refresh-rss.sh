#!/bin/bash

echo "🚀 Manually triggering RSS feed update..."
echo ""

# Call the refresh endpoint
curl -X POST http://localhost:5000/api/rss-feeds/refresh \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN_HERE"

echo ""
echo ""
echo "✅ Done! Check the backend terminal for detailed logs."
