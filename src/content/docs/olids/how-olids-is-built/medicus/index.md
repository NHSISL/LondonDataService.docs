# Medicus source data

Information about the Medicus bulk extract and how it will be transformed into the One London Integrated Data Set (OLIDS).

Medicus is an agreed LDS variation and onboarding is underway. These documents are design material: nothing in them has yet been validated against real Medicus data. For status and dates, see [Supported source systems](../supported-source-systems.md).

## Contents

| Document | What it covers |
| --- | --- |
| [Schema](Medicus-schema.md) | Files, delta behaviour, tables and columns of the bulk extract |
| [Table relationships](Medicus-table-relationships.md) | Diagrams of how the tables join, with the main join traps |
| [Transform guide](Medicus-to-OLIDS-transform-guide.md) | Table and column mapping to OLIDS, transform conventions and open decisions |

## Things to know

- Each run is one ZIP with one CSV per table. The first run is full; later runs are deltas.
- The bulk extract is a new service and is still changing.
- The schema here is a condensed reference. The [Medicus developer documentation](https://build.medicus.health/bulk-data-extracts/schema/) is authoritative.

## Keeping these up to date

When the extract schema changes, update the schema first, then the table relationships and the transform guide.
