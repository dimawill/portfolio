---
title: "Bedrock RAG Assistant with Source Citations"
category: ai-genai
summary: "CDK PoC for a document-grounded AWS study assistant using Bedrock Knowledge Bases, S3 Vectors and guarded, cited responses."
awsServices:
  - Amazon Bedrock
  - Amazon S3
  - Amazon S3 Vectors
  - AWS Lambda
  - Amazon API Gateway
  - Amazon CloudWatch
repoUrl: https://github.com/dimawill/bedrock-rag-assistant
demoUrl: https://github.com/dimawill/bedrock-rag-assistant
image: /images/genai-rag-assistant.svg
cover: /images/architecture-poc4.png
date: 2026-11-18
---

## Problem

A general-purpose assistant can make unsupported claims about AWS architecture. This proof of concept demonstrates retrieval from a small original study-note corpus, explicit refusal without evidence, and traceable S3 source references.

## Architecture

CDK defines a private encrypted S3 documents bucket, a Bedrock Knowledge Base backed by an S3 Vectors index, and an S3 data source synced explicitly by an operator. A throttled, API-key-required API Gateway invokes Node.js 22 Lambda to Retrieve up to four excerpts and Converse with a configurable generation model. Bedrock Guardrails checks PII and a denied topic; answers must cite retrieved excerpt numbers. Logs, alarms, unit/assertion tests, and an expected-source evaluation script round out the PoC. The code repository is published on GitHub. The dev stack was deployed and tested, then destroyed; the repository URL is not a live demo.

## Results

**Deployed and tested on 2026-12-28 (dev stack, eu-west-2).**

- `BedrockRag-dev` deployed to a London sandbox account on the first attempt in about 2 minutes. It used a Bedrock Knowledge Base backed by S3 Vectors, Titan Text Embeddings V2 for embeddings and Nova Lite for generation, behind an API Gateway API key with throttling.
- Three original sample documents were ingested; the ingestion job completed. Live evaluation passed 3 of 3 expected-source citation checks, covering security, reliability and cost guidance. The script checks cited source documents, not answer wording or correctness.
- After testing, the documents bucket was emptied and the CDK stack destroyed. A subsequent eu-west-2 check found no S3 Vectors buckets or knowledge bases, and the documents bucket returned 404.

**Not yet measured or tested:** refusal without evidence, PII and denied-topic guardrail blocking, latency, cost, prod stage, real (non-sample) documents and retrieval quality beyond the three checks.
