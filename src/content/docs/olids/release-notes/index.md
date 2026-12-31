# OLIDS Release Notes

This location provides a single place to review changes across the OLIDS delivery stack.

## Latest releases

- OLIDS_Share: [v2.3.0](./1_OLIDS_Share/v2.3.0.md)
- EMIS_OLIDS: [v2.6.4](./2_EMIS_OLIDS/v2.6.4.md)
- TPP_OLIDS: [v2.4.1](./3_TPP_OLIDS/v2.4.1.md)
- OLIDS_Enrichment: [v4.2.7](./4_OLIDS_Enrichment/v4.2.7.md)

## Structure

Release notes are grouped by repository as OLIDS is delivered as a linked set of dbt projects with package dependencies:

- **1_OLIDS_Share**: Core engine repository containing shared macros and common components.
- **2_EMIS_OLIDS**: Dataset-specific repository containing logic to ingest, sequence, and model EMIS data into the OLIDS structure.
- **3_TPP_OLIDS**: Dataset-specific repository containing logic to ingest, sequence, and model TPP data into the OLIDS structure.
- **4_OLIDS_Enrichment**: Collation repository where datasets are combined and enriched with:
	- PDS (Personal Demographics Service) responses
	- UPRN (Unique Property Reference Number) matches
	- National Data Opt-Out outcomes

```mermaid
flowchart LR
    id1[OLIDS_Share]
    id2[EMIS_OLIDS]
    id3[TPP_OLIDS]
    id4[OLIDS_Enrichment]

    id1 --> id2
    id1 --> id3
    id1 --> id4

    id2 --> id4
    id3 --> id4
```

## Release Note Source

Release notes are auto-generated in the delivery repositories and then copied into the relevant sub-folder here.

Where available, entries should include traceability links (for example PRs and work items). Users may not be able to access these links until such time as we are able to make the source repositories public.

## Publishing Cadence

Releases are not published on a scheduled cadance. Instead releases are published as soon as possible upon successful completion of internal tests
