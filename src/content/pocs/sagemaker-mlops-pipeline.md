---
title: "SageMaker Demand Forecasting MLOps Pipeline"
category: ml-engineering
summary: "CDK-orchestrated XGBoost demand forecasting with synthetic data, held-out RMSE gate, Model Registry, opt-in batch and disabled-by-default endpoint deployment."
awsServices:
  - Amazon SageMaker AI
  - AWS Step Functions
  - AWS Lambda
  - Amazon S3
  - Amazon CloudWatch
  - AWS IAM
repoUrl: https://github.com/dimawill/sagemaker-mlops-pipeline
demoUrl: https://github.com/dimawill/sagemaker-mlops-pipeline
image: /images/ml-mlops-pipeline.svg
cover: /images/architecture-poc3.png
date: 2026-11-18
---

## Problem

Show how a repeatable training workflow can reject weak forecasts before publication, without leaving expensive real-time inference running by default. The input is a small, reproducible synthetic daily-demand CSV; it is illustrative, not production demand.

## Architecture

CDK provisions encrypted private input/artifact S3 buckets, a Step Functions state machine, SageMaker XGBoost training and batch evaluation, a Lambda held-out RMSE gate, SageMaker Model Registry, and failure/timeout alarms. An execution can request a second batch transform; a separate CDK flag enables real-time endpoint creation and data capture, default OFF. The Python preparation/metric scripts, tests, architecture diagram and manual OIDC workflow are in the repository. The code repository is published on GitHub. The dev stack was deployed and tested, then destroyed after testing; there is no live demo or hosted AWS resource.

## Results

**Deployed and tested on 2026-12-10 (dev stack, eu-west-2).**

- `DemandForecastMlops-dev` deployed to a sandbox account in about 82 seconds. One successful end-to-end Step Functions run took about 7 minutes 20 seconds: Lambda data prep → SageMaker XGBoost training on one `ml.m5.large` → held-out batch transform → RMSE gate → Model Registry.
- Held-out RMSE was **2.66** against the gate threshold of **15** (`passed: true`); the registry showed model version **1**, status **Approved**. This was **synthetic data** (240 generated demand days, chronological 70/15/15 split): it verifies the pipeline and gate, **not** business results or real-world forecasting accuracy.
- Optional batch inference was off (`runBatch: false`); no real-time endpoint was created. Six CDK assertion tests passed. The dev stack is destroyed after testing; no live resources are hosted.

**What deploying taught me:**

- The workflow role needed `sagemaker:AddTags`; without it, training-job creation failed.
- Model Registry IAM permission and the registration Lambda setting needed the package group's plain name rather than its full ARN; registration was denied until corrected.
- The register function needed read access to the trained model under `models/`; without it, `CreateModelPackage` failed validation.

Three earlier executions failed, one for each issue, before the fourth succeeded; each failed run cost only pence. All three fixes were verified by the successful run.

**Not yet measured:** exact cost, optional batch inference, real-time endpoint, Model Monitor, prod stage, or accuracy on real (non-synthetic) data.
