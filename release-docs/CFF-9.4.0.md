# Check For Flooding Release

- Version: 9.4.0
- Proposed Release Date: 10/12/2026
- Jira Release Overview: https://eaflood.atlassian.net/projects/FSR/versions/48430/tab/release-report-all-issues


## Tickets


FSR_1757 - Live Incident - update fwfi loader to still continue when the are issues with the file


## Instructions

1. LFW_{STAGE}_99_UPDATE_FWFI_LOADER_PIPELINE
      - Change Jenkins job config - APP_REPO_BRANCH=release/9.4.0 and execute

1. Execute LFW_{STAGE}_01_DEPLOY_APPLICATION - Tag - v9.4.0

2. Execute LFW_{STAGE}_03_DEPLOY_SERVICE - Tag - v9.4.0

3. Wait 60 seconds

4. Execute smoke tests and forward results

## Related Infrastructure Changes Required

- None
