# Direct sponsorship

The public sponsorship page is /sponsor/. It contains an illustrative placement, not a live ad. No third-party ad scripts or analytics are added.

## Sponsorship invitation

When no valid paid campaign is configured, a compact invitation links to /sponsor/. Set SPONSOR_INVITATION_ENABLED=false to hide the invitation. Disable both the campaign and invitation for a banner-free site. Neither appears on /sponsor/ or in print.

## Activate a campaign

Set these environment variables on the web service only after a sponsorship agreement is signed:

- SPONSOR_ENABLED=true
- SPONSOR_NAME (up to 60 characters)
- SPONSOR_MESSAGE (up to 140 characters)
- SPONSOR_URL (HTTPS destination, optionally with campaign parameters)

Redeploy/restart to pick up changes. To disable the paid placement, set SPONSOR_ENABLED=false. Missing or invalid settings never render a paid placement. The banner is hidden when printing and omitted on the sponsorship page.

## Sales process

Verify human pageviews and audience geography with privacy-friendly analytics before quoting impressions or pricing. Agree on dates, creative, destination, exclusivity and reporting in writing. Avoid adding tracking pixels or third-party scripts without separate review. Update the public contact link to a dedicated sponsorship inbox if desired.

The previous Warp sponsorship is documented in PR #356.
