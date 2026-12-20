# 13 — Security & Cost Audit

## Security Findings
| Severity | Finding | Location | Remediation |
|---|---|---|---|
| **High** | Wildcard CORS (`allow_origins=["*"]`) | `backend/pardasutra/api.py:94` | Restrict to deployed HTTPS frontend domain |
| **High** | No authentication on API routes | `backend/pardasutra/api.py` | Add Cognito JWT / API Gateway authorizer |
| **Medium** | `WeatherIngestFunction` missing least-privilege IAM policies & handler | `infra/template.yaml:128-138` | Add `DynamoDBCrudPolicy`, `SNSPublishMessagePolicy`, `PARDASUTRA_AWS_MODE: live` |
| **Pass** | Zero hardcoded AWS access keys or secrets in repo | Codebase check | Keep using IAM roles / Secrets Manager |
| **Pass** | S3 `EvidenceBucket` has `AES256` encryption enabled | `infra/template.yaml:57-60` | Also confirm Block Public Access is ON in prod |

## Cost-Control Measures (No Paid Resources Created Yet)
- DynamoDB uses **`PAY_PER_REQUEST`** (zero idle charge for hackathon traffic).
- `WeatherForecastsTable` uses **TTL (`expires_at`)** to avoid unbounded storage growth.
- Recommended before going live: set an **AWS Budget alert** (e.g., `$5/month`), set CloudWatch log retention (`7–14 days`), add S3 lifecycle rule to expire evidence PNGs after 30 days, and avoid continuous raw video uploads.
