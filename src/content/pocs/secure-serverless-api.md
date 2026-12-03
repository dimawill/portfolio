---
title: "Secure Serverless API Foundation"
category: solutions-architecture
summary: "AWS CDK proof of concept for a Cognito-protected notes REST API backed by Lambda and DynamoDB."
awsServices:
  - Amazon Cognito
  - Amazon API Gateway
  - AWS Lambda
  - Amazon DynamoDB
  - Amazon CloudWatch
  - AWS X-Ray
repoUrl: https://github.com/dimawill/serverless-product-foundation
demoUrl: https://github.com/dimawill/serverless-product-foundation
image: /images/serverless-foundation.svg
date: 2026-11-17
---

## Problem

Show a repeatable starting point for a small multi-user API with authenticated routes, tenant-aware data access, basic observability and a clear deployment path—without claiming production readiness.

## Architecture

![Architecture diagram of the serverless notes API on AWS: Cognito, API Gateway, Lambda, DynamoDB, CloudWatch and X-Ray](https://portfolio.cloudheightsolutions.com/images/PoC%201%20SERVERLESS%20notes%20API%20on%20AWS%20copy.png)

AWS CDK provisions a Cognito user pool and public CLI app client, a Cognito-authorized API Gateway REST API, a Node.js 22 Lambda for notes CRUD and an on-demand DynamoDB table keyed by JWT `sub` with PITR. Includes CloudWatch alarms and bounded log retention, X-Ray tracing, per-stage throttling, a manual OIDC-based GitHub Actions deploy path and tests. [Architecture SVG](https://raw.githubusercontent.com/dimawill/serverless-product-foundation/main/images/serverless-foundation.svg). WAF is intentionally optional because it has recurring costs.

## Results

**Deployed and smoke-tested on 2026-12-01 (dev stack, eu-west-2).**

- The `ServerlessNotes-dev` CDK stack deployed in a sandbox AWS account in about 92 seconds.
- An unauthenticated API request returned `401 Unauthorized`.
- Cognito sign-up, email verification and sign-in worked. The smoke test created, listed/read, updated and deleted a note through the API (`CRUD smoke test passed`).
- All 10 unit and CDK assertion tests pass. The Lambda runtime is Node.js 22.
- The dev stack was torn down with `cdk destroy`; no live API endpoint is hosted. The repository URL is not a hosted demo.

**Not yet measured:** latency, load, cost, restore/PITR, or prod stage deployment.
