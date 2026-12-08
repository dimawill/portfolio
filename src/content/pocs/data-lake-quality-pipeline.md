---
title: "Serverless Data Lake with Quality Checks"
category: data-engineering
summary: "AWS CDK PoC for bounded public-data ingestion, Spark validation, partitioned S3 Parquet and Athena quality reporting."
awsServices:
  - Amazon S3
  - AWS Glue
  - Amazon Athena
  - Amazon EventBridge Scheduler
  - Amazon EventBridge
  - Amazon CloudWatch
repoUrl: https://github.com/dimawill/data-lake-quality-pipeline
demoUrl: https://github.com/dimawill/data-lake-quality-pipeline
image: /images/data-lake-quality.svg
cover: /images/architecture-poc2.png
date: 2026-11-18
---

## Problem

Demonstrate a practical, repeatable batch lake pattern that separates clean and rejected rows, exposes data-quality metrics and makes analysis queryable without claiming unverified production results.

## Architecture

CDK provisions four encrypted, private S3 zones (raw, curated, rejected, Athena results), explicit Glue catalog tables, a Glue 4.0 Spark ETL job with schema/null/range/deduplication checks, partitioned Parquet, JSON audit summaries, and an Athena workgroup with a per-query scan cap. An optional disabled EventBridge Scheduler trigger and a CloudWatch job-failure alarm are included. A bounded Chicago public taxi sample ingestion script, SQL examples, tests and manual OIDC deployment workflow live in the repository. The code repository is published on GitHub. The dev stack was deployed and tested on 2026-12-03, then destroyed after testing; no live resources are hosted.

## Results

**Deployed and tested on 2026-12-03 (dev stack, eu-west-2).**

- CDK stack `DataLakeQuality-dev` deployed to a sandbox account in about 92 seconds. The dev stack is destroyed after testing, so no live resources are hosted.
- Clean run: 500 real rows from a bounded six-hour window of the public Chicago taxi trips dataset on 2023-01-01; 500 processed, 500 accepted, 0 invalid, 0 duplicates.
- Bad-data test: a second file added 5 deliberately planted rows (negative fare, missing trip ID, 99999 miles, invalid timestamp, exact duplicate trip ID). Final run: 505 processed, 500 accepted, 4 invalid, 1 duplicate, 5 rejected (0.99%).
- Two earlier runs showed 504 processed, 500 accepted, 3 invalid, 1 duplicate: the planted file lacked a header, so Spark consumed its first row as the header. Adding the header produced the expected 505/500/4/1.
- Glue job runtime was about 90 seconds for this small sample. Athena, using a workgroup with a scan cap, returned 500 trips for 2023 with average fare 15.98; the `quality_reports` query lists 4 runs.
- Tests passed: 4 CDK assertion tests and 18 Python tests.

**What deploying taught me**

- Glue could not import the helper module when uploaded as a hash-named single file; it is now shipped as a zip.
- A rerun hit S3 AccessDenied on the `trips_$folder$` marker object; a tightly scoped delete permission fixed it.
- Athena partition projection used a `2010/01/01` range with a `yyyy-MM-dd` format; the range was corrected. The public-data download also hung without a time filter, so ingest now uses a bounded time window.

**Not yet measured:** cost, performance at scale, prod stage or scheduled runs. These results cover a 500-row sample only.
