---
source: https://kubernetes.io/docs/concepts/overview/
retrieved: 2026-08-21
---

# Kubernetes Overview

Kubernetes is an open-source platform for managing containerized workloads and services via
declarative configuration and automation. Google open-sourced it in 2014, building on 15+ years
of internal production experience.

## Core capabilities
Service discovery and load balancing, storage orchestration, automated rollouts/rollbacks,
automatic bin packing, self-healing, secret/config management, batch execution, horizontal
scaling, IPv4/IPv6 dual-stack, extensibility without upstream code changes.

## What Kubernetes is NOT
Not a traditional PaaS. Does not deploy source code, build applications, provide built-in
middleware/databases, dictate CI/CD workflows, or mandate logging/monitoring solutions.

## Operational characteristics
- 100+ concept sections across architecture, workloads, networking, storage, security, and
  cluster administration in the official docs — implies a steep learning curve for full mastery.
- Extensive, mature ecosystem: kubectl, kubeadm, kube-proxy, kube-scheduler, Custom Resources,
  operator patterns, multiple actively maintained versions.
- OS- and hardware-agnostic; runs identically across on-prem and all major public clouds;
  migrated from dockershim to CRI-compatible runtimes for runtime portability.

## Historical context
Deployment evolution: physical servers → virtualized (VMs) → containers. Kubernetes emerged to
manage containerized workloads at the scale that manual container orchestration can't handle.
