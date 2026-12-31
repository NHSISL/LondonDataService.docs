---
title: GP systems covered
description: Which GP clinical systems the London Data Service takes data from, and how a new one is added.
sidebar:
  order: 2
---

*Status as at 30 December 2026.*

The London Data Service (LDS) ingests, standardises and securely distributes GP clinical data across London's Integrated Care Boards (ICBs). This page sets out which GP clinical systems are in scope, and how a new one can be added.

---

## Source systems

| System | Ingestion route | Status |
|---|---|---|
| **TPP SystmOne** | TPP gateway | In scope since the service was established |
| **EMIS Web** | IM1 bulk feed | In scope since the service was established |
| **Medicus** | Medicus bulk extract (IM1) | Agreed variation. Onboarding underway |
| **Vision** | None | Out of scope |

A small number of community and health data flows are also included, where they follow the same IM1 ingestion pattern.

**Vision**, a legacy GP clinical system, was considered and excluded when the service was established. ICBs were advised at the time that other new or emerging suppliers would not be included automatically, and would need a separate, formally scoped process.

### Specifications and mappings

| System | Specification | Mapping to OLIDS |
| --- | --- | --- |
| EMIS Web (Optum) | [Source tables (v8.2)](../how-olids-is-built/emis/source-tables.md) | [How it maps to OLIDS](../how-olids-is-built/emis/how-it-maps-to-olids.md) |
| TPP SystmOne | Not yet published here | Not yet published here |
| Medicus | [Source tables (draft)](../how-olids-is-built/medicus/source-tables.md) | [How it will map to OLIDS (draft)](../how-olids-is-built/medicus/how-it-will-map-to-olids.md) |

Specifications are those supplied by the data publisher or supplier.

---

## Medicus

Medicus is the first substantively new GP clinical system to receive NHS approval in approximately 25 years, and was formally approved by NHS England in June 2025. A small number of London practices have already moved to it, and others may follow.

In 2026 the OneLondon Health Data (OLHD) Board approved a variation to add Medicus to the LDS. The OneLondon Shared Service and the London Data Service are committed to onboarding Medicus data, so that practices which move to Medicus remain covered.

### Progress

| Stage | Position |
| --- | --- |
| Variation | Approved |
| Scoping | Complete |
| Ingestion | Underway |
| Transformation into OLIDS | Expected to start on 12 January 2027 |
| User acceptance testing (UAT) | Window currently forecast to open at the end of March 2027 / beginnning of April 2027 |

Dates are current predictions and may change.

### Bulk extract maturity

The Medicus bulk extract is confirmed as available. It is a new service and is still changing, which may create practical challenges during ingestion and could affect the timelines above.

---

## Adding another source system

The LDS welcomes innovation in GP clinical systems and recognises the importance of data coverage across all London practices. Any further extension of ingestion scope is a **formal programme variation**, not an operational change.

### Principles

- **Scope is defined and funded.** The LDS was scoped, funded and resourced at inception to support TPP and EMIS extracts. Any extension is a material change to that scope.
- **Technical readiness must be confirmed.** A suitable bulk extraction mechanism must exist, be stable and accredited, and be compatible with the LDS ingestion architecture.
- **Resource implications are significant.** Onboarding a clinical system needs technical scoping, data modelling, information governance review, security assessment, testing and ongoing maintenance. This is comparable in scale to other major LDS onboarding programmes and cannot be absorbed within existing operational resource.
- **Governance precedes delivery.** No detailed scoping, planning or build starts until the relevant ICB or ICBs have submitted a formal **variation request** to the OLHD Board, and the variation has been approved by all partner organisations.

### Process

1. **Submit a formal variation request** to the OLHD Board as part of the relevant annual plan cycle.
1. **Set out the case** in the request: clinical and operational need, number of practices affected, expected growth in adoption, and benefits to population health analytics.
1. **Technical scoping.** On receipt, the OneLondon Product and Technical teams assess the bulk feed status of the system, infrastructure requirements, information governance implications, resource and cost.
1. **Business case and delivery plan**, with resource and funding requirements clearly identified, before any commitment to delivery.
1. **Approval** of the business case by the OLHD Board and all partner ICBs, before any build or integration work starts.

---

*For further information, please contact the OneLondon Programme team.*
