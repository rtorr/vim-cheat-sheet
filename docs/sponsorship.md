# Direct sponsorship

The public sponsorship page is /sponsor/. It contains an illustrative placement, not a live ad. No third-party ad scripts or analytics are added.

## Activate a campaign

Set these environment variables on the web service only after a sponsorship agreement is signed:

- SPONSOR_ENABLED=true
- SPONSOR_NAME (up to 60 characters)
- SPONSOR_MESSAGE (up to 140 characters)
- SPONSOR_URL (HTTPS destination, optionally with campaign parameters)

Redeploy/restart to pick up changes. To disable, set SPONSOR_ENABLED=false. Missing or invalid settings fail closed. The banner is hidden when printing and omitted on the sponsorship page.

## Sales process

Verify human pageviews and audience geography with privacy-friendly analytics before quoting impressions or pricing. Agree on dates, creative, destination, exclusivity and reporting in writing. Avoid adding tracking pixels or third-party scripts without separate review. Update the public contact link to a dedicated sponsorship inbox if desired.

The previous Warp sponsorship is documented in PR #356.
