---
title: "Real-time Payment Fraud Decisioning"
category: data-engineering
summary: "Streaming vs batch fraud decisioning on synthetic UK payments, with an AWS CDK stack (Kinesis, Lambda, DynamoDB, SQS) and measured decision latency."
awsServices:
  - Amazon Kinesis Data Streams
  - AWS Lambda
  - Amazon DynamoDB
  - Amazon SQS
  - Amazon CloudWatch
repoUrl: https://github.com/dimawill/realtime-payments-pipeline
demoUrl: https://github.com/dimawill/realtime-payments-pipeline
image: /images/realtime-payments.svg
cover: /images/architecture-poc5.png
date: 2026-12-10
---

## Problem

A fraud decision that arrives after a payment has been released can only report the loss. This PoC puts a number on the difference: the same rules, applied to the same synthetic day of payments, once as a streaming pipeline and once as hourly, four-hourly and nightly batches. Only the timing differs.

## Architecture

A single rule-based scorer is shared by both pipelines so the comparison isolates timing. Locally, a Python benchmark runs the day through a Kafka-shaped in-process broker (keyed partitions, offsets, consumer lag, a dead-letter topic with repair and replay) and through batch schedules, and builds a self-contained results dashboard. On AWS, an AWS CDK (Python) stack runs the same scorer: payments are keyed by account onto a Kinesis data stream, a Lambda function reads each account's state from DynamoDB, scores the payment, writes the state back and records the decision and its latency. Malformed events go to an SQS dead-letter queue with a reason. CloudWatch alarms cover the dead-letter queue, Lambda errors and consumer lag. The code repository is published on GitHub. The dev stack was deployed and tested on 2026-12-10, then destroyed; no live resources are hosted.

## Results

**Deployed and tested on 2026-12-10 (dev stack, us-east-1).**

- Local benchmark on seeded synthetic data (50,000 payments, 500 planted fraud events): streaming stopped 344 of 500 inside a 2 second release window, with £92,457 gross exposure. At every batch cadence, 0 were stopped in time, with £448,604 gross exposure. Detection was identical; only the timing differed. Gross exposure is before cost-sharing or recoveries.
- The CDK stack deployed to a dev account in about 80 seconds. 36 tests passed locally, including template assertions.
- On AWS, with 5,000 synthetic payments sent steadily at 40 per second to a stream with 2 shards and an enhanced fan-out consumer: median decision latency 134 ms, p95 252 ms, p99 335 ms, slowest 1.04 s (Lambda decision time minus Kinesis arrival time, cold starts included). The decisions matched the local scorer on every event.
- The local benchmark had assumed a 5 ms hop; the measured median is 134 ms, still well inside the 2 second window.

**What deploying taught me**

- My first AWS runs gave 31 s, then 1.8 s, then 0.9 s. The cause was my own load generator: it sent 100 events per call, so each batch arrived as a burst and queued behind itself. At 200 events per second this setup also saturated (roughly 80 events per second). Sending 10 per call gave the steady-load figure above.
- Kinesis delivers at least once, so the handler checks for an existing decision before scoring, otherwise a retried batch would update an account's state twice.

**Not yet measured:** cost, repeat runs for variance, capacity beyond this configuration, and a polling-consumer run at 10 events per call, so the benefit of enhanced fan-out is not separated from the effect of steadier load. All data is synthetic and the scorer is a transparent rule set, not a model.
