#!/bin/bash
npx wrangler d1 execute mutual-swipe --local --command "DELETE FROM swipes; DELETE FROM matches; DELETE FROM blocks; DELETE FROM reports; DELETE FROM sessions; DELETE FROM rate_limits; DELETE FROM profiles; DELETE FROM meta;" >/dev/null 2>&1
