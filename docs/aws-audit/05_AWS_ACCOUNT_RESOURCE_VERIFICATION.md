# 05 — AWS Account Resource Verification

**Status:** **AWS account verification could not be completed from the current environment.**

## Evidence Observed
- `aws --version`: `CommandNotFoundException` (AWS CLI not installed)
- `sam --version`: `CommandNotFoundException` (SAM CLI not installed)
- `docker --version`: `CommandNotFoundException` (Docker not installed)
- `%USERPROFILE%\.aws\credentials`: `NOT_FOUND`
- `%USERPROFILE%\.aws\config`: `NOT_FOUND`

*Per audit rules, we do NOT assume resources do not exist in your AWS account — they simply cannot be verified until AWS CLI is installed and authenticated with read-only IAM credentials.*

## Read-Only Commands You Can Run Locally After Installing AWS CLI
```powershell
aws sts get-caller-identity
aws cloudformation list-stacks --region ap-south-1
aws lambda list-functions --region ap-south-1
aws dynamodb list-tables --region ap-south-1
aws s3 ls
aws iot list-topic-rules --region ap-south-1
aws sns list-topics --region ap-south-1
aws events list-rules --region ap-south-1
```
