# Check For Flooding Release

- Version: 9.3.1
- Proposed Release Date: 8th December 2026
- Jira Release Overview: https://eaflood.atlassian.net/projects/FSR/versions/48393/tab/release-report-all-issues


## Tickets

  
- FSR-1678 | Webchat messages are parsed as HTML without sanitisation 


## Instructions


1. Execute LFW_{STAGE}_01_DEPLOY_APPLICATION - Tag - v9.3.1

2. Execute LFW_{STAGE}_03_DEPLOY_SERVICE - Tag - v9.3.1

3. Wait 60 seconds

4. Execute smoke tests and forward results


## Related Infrastructure Changes Required

- None
