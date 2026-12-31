---
title: EMIS
description: The EMIS data supplied to the London Data Service, and where to find its documents.
sidebar:
  label: Overview
  order: 1
---

Source specifications for the EMIS Web (Optum) data supplied to the London Data Service (LDS) by the IM1 bulk feed.

## Versions

| EMIS version | LDS version | Notes |
| --- | --- | --- |
| v5.0 - v8.1 | n/a | Not used by the LDS, or used during build phase only |
| v8.2 | v1 | First version of live data consumed by the service |

## Contents

| Document | What it covers |
| --- | --- |
| [Specification v8.2](source-tables.md) | Table inventory and schema for the version in live use |
| [Specification v8.0](../../../../../../OLIDS/Documentation/Source-data/optum-emis/EMIS-specification-v8p0.md) | Earlier version, for reference |
| [Schema change history](change-history.md) | Changes between versions, as reported by EMIS |
| [Questions and answers](questions-and-answers.md) | Operational and technical questions on the data and its ingestion |
| [EMIS to OLIDS mapping](how-it-maps-to-olids.md) | How EMIS source objects are transformed into OLIDS |

See also [Supported source systems](../../about/gp-systems-covered.md).
