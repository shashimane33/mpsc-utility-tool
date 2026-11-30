# 1. Reset local D1 SQLite state so qa-seed.sql's CREATE TABLE statements succeed cleanly
    Remove-Item -Recurse -Force .wrangler\state\v3\d1
    # 1. export 
    npx wrangler d1 export DB --remote --env qa --output tmp/qa-seed.sql

    # 2. Import the full QA seed (schema + migrations + PYQs + guest sample)
    npx wrangler d1 execute DB --local --env qa --file tmp\qa-seed.sql

    # 3. Quick sanity check that rows exist locally
    npx wrangler d1 execute DB --local --env qa --command "SELECT COUNT(*) AS guest_sample_count FROM prep_guest_sample_questions;"