![Infra Diagram](./docs/infra.png)

# Finquo Infra

### AWS Account

1. Go to [AWS](https://ap-south-1.signin.aws.amazon.com/)
2. Create or Login to root account
3. Create a new user in [IAM](https://ap-south-1.console.aws.amazon.com/iam)
4. Attach "AdministratorAccess" policy to user
5. After creation, go to the user's Security credentials section
6. Create an "Access keys" with use case "Command Line Interface (CLI)"
7. Download the .csv file containing the access key ID & Secret
8. Create the OpenTofu state bucket **in that account**. S3 names are global, so each environment gets its own — run only the one matching the account you are in:

```bash
# development (local account)
aws s3api create-bucket --bucket finquo-junior-opentofu-development --region ap-south-1 --create-bucket-configuration LocationConstraint=ap-south-1

# production (separate account)
aws s3api create-bucket --bucket finquo-junior-opentofu-production --region ap-south-1 --create-bucket-configuration LocationConstraint=ap-south-1
```

9. Turn on versioning, so a corrupted state file can be rolled back:

```bash
# development
aws s3api put-bucket-versioning --bucket finquo-junior-opentofu-development --versioning-configuration Status=Enabled

# production
aws s3api put-bucket-versioning --bucket finquo-junior-opentofu-production --versioning-configuration Status=Enabled
```

10. Pass the bucket to every `tofu init`, since it is intentionally not in the `backend` block:

```bash
cd infra/state
tofu init -backend-config="bucket=finquo-junior-opentofu-development"   # or finquo-junior-opentofu-production
```

The media bucket (`finquo-junior-media-<environment>`) is created by Terraform, not by hand.

11. Get Database URL

`tofu output` reads the initialized backend, so initialize `infra/state` first:

```bash
# production
cd infra/state
tofu init -backend-config="bucket=finquo-junior-opentofu-production"
tofu output -raw database_url

# or development
cd infra/state
tofu init -backend-config="bucket=finquo-junior-opentofu-development"
tofu output -raw database_url
```

12. Wire DNS for the deployment

Terraform creates the ACM certificate first and waits for DNS validation. CloudFront is created only after the certificate is `ISSUED`. Both records are explicit CNAMEs — do not use a `*.finquo.ai` wildcard for the app hostname.

a. While the deploy is waiting, get the ACM validation CNAME:

```bash
# production
CERT_ARN=$(aws acm list-certificates --region us-east-1 \
  --query "CertificateSummaryList[?DomainName=='app.finquo.ai'] | sort_by(@, &CreatedAt) | reverse(@) | [0].CertificateArn" \
  --output text)

# or development
CERT_ARN=$(aws acm list-certificates --region us-east-1 \
  --query "CertificateSummaryList[?DomainName=='dev.finquo.ai'] | sort_by(@, &CreatedAt) | reverse(@) | [0].CertificateArn" \
  --output text)

aws acm describe-certificate --region us-east-1 \
  --certificate-arn "$CERT_ARN" \
  --query 'Certificate.{Status:Status,Validation:DomainValidationOptions[0].ResourceRecord}' \
  --output json
```

Add the returned `Name` → `Value` as a CNAME for the matching environment.

b. Wait for the certificate to be issued:

```bash
aws acm describe-certificate --region us-east-1 \
  --certificate-arn "$CERT_ARN" \
  --query 'Certificate.Status' --output text
```

c. Once the deploy finishes, get the CloudFront target:

```bash
# production
aws cloudfront list-distributions \
  --query "DistributionList.Items[?contains(Aliases.Items, 'app.finquo.ai')].DomainName | [0]" \
  --output text

# or development
aws cloudfront list-distributions \
  --query "DistributionList.Items[?contains(Aliases.Items, 'dev.finquo.ai')].DomainName | [0]" \
  --output text
```

Add `app.finquo.ai` or `dev.finquo.ai` → that `*.cloudfront.net` value as a CNAME.

d. Troubleshooting `CAA_ERROR`

If the certificate is `FAILED` with `CAA_ERROR`, check for a wildcard CNAME loop:

```bash
# production
nslookup -type=CNAME app.finquo.ai
nslookup -type=CNAME anything.finquo.ai

# or development
nslookup -type=CNAME dev.finquo.ai
nslookup -type=CNAME anything.finquo.ai
```

If `*.finquo.ai` points at another CNAME that points back to itself, remove or narrow the wildcard, or add an explicit app record. A failed certificate cannot be retried as-is; taint it and re-run the deploy:

```bash
# production
cd infra/app
tofu init -backend-config="bucket=finquo-junior-opentofu-production"
tofu taint aws_acm_certificate.cloudfront

# or development
cd infra/app
tofu init -backend-config="bucket=finquo-junior-opentofu-development"
tofu taint aws_acm_certificate.cloudfront
```
