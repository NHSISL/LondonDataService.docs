# OLIDS Known Issues

This document tracks confirmed data transformation issues, data supplier issues, schema quirks, and pipeline limitations in the **OneLondon Integrated Data Set (OLIDS)**. Where possible, recommended SQL workarounds are provided for analysts.

> **Found a new issue?** Please check the summary table below first, then raise a report via [GitHub Issues](../../issues/new/choose).

## Contents

- [OLIDS Known Issues](#olids-known-issues)
  - [Contents](#contents)
  - [Status Legend](#status-legend)
  - [Summary of Active Issues and Deviations](#summary-of-active-issues-and-deviations)
  - [Detailed Issue Log](#detailed-issue-log)
    - [🔴 Open Issues](#-open-issues)
    - [🟡 Pending Release](#-pending-release)
    - [🔵 Change Requests](#-change-requests)
  - [🟢 Resolved Issues](#-resolved-issues)
    - [🟢 Fixed issues](#-fixed-issues)
    - [⭕ Accepted issues](#-accepted-issues)

---

## Status Legend

| Symbol | Status | Meaning |
| :--- | :--- | :--- |
| 🔴 | **Open** | Active issue with no resolution date set yet. |
| 🟡 | **Pending release** | A fix exists and is awaiting deployment. |
| 🔵 | **Change request** | A behaviour/enhancement change has been requested, not a defect. |
| 🟢 | **Closed: fixed** | A fix has been applied to address the issue. |
| ⭕ | **Closed: accepted** | An issue will be accepted as a gap without fixes applied. |

---

## Summary of Active Issues and Deviations

| ID | Status | Affected Table(s) / Column(s) | Summary | Date Identified |
| :--- | :--- | :--- | :--- | :--- |
| [80279](#80279) | 🔴 Open | `observation` (`clinical_code`, `effective_date`) | Patients with no National Opt-out record | 2026-11-17 |
| [77864](#77864) | 🔴 Open | `patient_address` (`lsoa_2011_code`) | Multiple `PERSON_ID`s with the same `SK_PATIENT_ID` | 2026-11-06 |
| [75250](#75250) | 🔴 Open | `patient_address` (`postcode`) | Not all patient addresses have a related LSOA | 2026-10-23 |
| [73984](#73984) | 🔴 Open | `person` (address fields) | Person addresses include current addresses for deducted patients | 2026-10-09 |
| [75269](#75269) | 🟡 Pending release | `person` (`lds_is_deleted`) | `PERSON.LDS_IS_DELETED` set to true even though related patient is not deleted | 2026-10-23 |
| [75220](#75220) | 🟡 Pending release | `patient_opt_out` | Opt-out tracking does not include unique PDS responses | 2026-10-23 |
| [73481](#73481) | 🔵 Change request | Multiple event tables | Unable to deduplicate EMIS GP2GP record shares | 2026-10-05 |
| [TPP-SCR](#tpp-scr) | 🔵 Change request | All tables | TPP shared care records included in GP extracts | — |

---

## Detailed Issue Log

### 🔴 Open Issues

<details id="80279">
<summary><strong>🔴 80279: Patients with no National Opt-out record</strong> (click to expand)</summary>
<br>

  > | Ticket | Status | Affected Table(s) | Affected Column(s) | Source System(s) | GitHub |
  > | :--- | :--- | :--- | :--- | :--- | :--- |
  > | [80279](https://sd.londonhds.nhs.uk/a/tickets/80279) | 🔴 Open | `national_data_opt_out` | *n/a* | All | — |
  > 
  > **Description:** A number of patients exist within the `OLIDS.patient` object who do not have an associated national data opt-out record.
  > National opt-out tracking relies on a request using the NHS number supplied by the clinical system. If this value is invalid, empty, or incomplete, tracking is not possible—and no information is currently > available in the pseudonymised `patient` object to distinguish valid NHS numbers from erroneous ones.
  >
  > **Resolution Plan:** Additional validation flags will be added to the `patient` object to indicate whether the supplied NHS number is complete, valid, and unlikely to be a test number.
  >

  > [!WARNING]
  > **Workaround:** None currently available.

 
  ---

  [↑ Back to top](#olids-known-issues)
</details>
<br>

<details id="77864">
<summary><strong>🔴 77864: Multiple PERSON_IDs with the same SK_PATIENT_ID</strong> (click to expand)</summary>
<br>

  | Ticket | Status | Affected Table(s) | Affected Column(s) | Source System(s) | GitHub |
  | :--- | :--- | :--- | :--- | :--- | :--- |
  | [77864](https://sd.londonhds.nhs.uk/a/tickets/77864) | 🔴 Open | `person`, `patient` | `person.id`, `patient.sk_patient_id` | All | — |

  The `sk_patient_id` is keyed against the supplied NHS number from the patient record, whereas `person.id` is a resolved person from PDS searches. Consequently, two or more distinct patient records—each with a different `patient.sk_patient_id`—can match to the same `person.id`.

  Additionally, patient records exist within supplier datasets that are not flagged as test cases, even though their NHS numbers and patient names strongly indicate they are test patients. These test NHS numbers can link to the same resolved or unresolved `person.id` when different test patients share similar attributes.

  > [!WARNING]
  > **Workaround:** None currently available.

  ---

  [↑ Back to top](#olids-known-issues)
</details>
<br>

<details id="75250">
<summary><strong>🔴 75250: Not all PATIENT_ADDRESS postcodes have a related LSOA (pseudonymised)</strong> (click to expand)</summary>
<br>

  | Ticket | Status | Affected Table(s) | Affected Column(s) | Source System(s) | GitHub |
  | :--- | :--- | :--- | :--- | :--- | :--- |
  | [75250](https://sd.londonhds.nhs.uk/a/tickets/75250) | 🔴 Open | `patient_address`, `patient_uprn` | `patient_address.postcode` | All | — |

  A large number of patients have been identified without a Lower Super Output Area (LSOA). It is currently not possible to determine whether this is caused by incomplete or invalid postcode information in the supplied data.

  > [!WARNING]
  > **Workaround:** None currently available.

  ---

  [↑ Back to top](#olids-known-issues)
</details>
<br>

<details id="73984">
<summary><strong>🔴 73984: PDS responses produce updated addresses for deducted patients</strong> (click to expand)</summary>
<br>

  | Ticket | Status | Affected Table(s) | Affected Column(s) | Source System(s) | GitHub |
  | :--- | :--- | :--- | :--- | :--- | :--- |
  | [73984](https://sd.londonhds.nhs.uk/a/tickets/73984) | 🔴 Open | `person` | Multiple address fields | All | — |

  The London Data Service (LDS) initiates a PDS trace for all patient records extracted from publishers, including patients who were deducted some time ago. Because PDS can only return a current-state response, a bulk extract containing historically deducted patients will trigger a PDS request that overwrites their record with their **current** address—which may differ from the address known to the publisher at the time of deduction.

  > [!TIP]
  > **Workaround:** Query the address fields in `patient_address` rather than the PDS response address fields in `person` to restrict results to addresses known by the publishers.

  ---

  [↑ Back to top](#olids-known-issues)
</details>
<br>

### 🟡 Pending Release

<details id="75269">
<summary><strong>🟡 75269: PERSON.LDS_IS_DELETED set to true even though related patient is not deleted</strong> (click to expand)</summary>
<br>

  | Ticket | Status | Affected Table(s) | Affected Column(s) | Source System(s) | GitHub |
  | :--- | :--- | :--- | :--- | :--- | :--- |
  | [75269](https://sd.londonhds.nhs.uk/a/tickets/75269) | 🟡 Resolved pending release | `person`, `patient` | `person.lds_is_deleted`, `patient.lds_is_deleted` | All | — |

  The deleted status of a `person` entity inherits the deleted status of the most recently arriving related `patient` record. When two or more patient records link to the same person, a deleted patient record arriving later will mark the `person` as deleted even though another related patient remains active.

  > [!TIP]
  > **Workaround:** Ignore `person.lds_is_deleted`. Instead, evaluate the minimum value of `patient.lds_is_deleted` (`MIN(patient.lds_is_deleted)`) across all related patient records.

  ---

  [↑ Back to top](#olids-known-issues)
</details>
<br>

<details id="75220">
<summary><strong>🟡 75220: Opt-out table does not include PDS responses</strong> (click to expand)</summary>
<br>

  | Ticket | Status | Affected Table(s) | Affected Column(s) | Source System(s) | GitHub |
  | :--- | :--- | :--- | :--- | :--- | :--- |
  | [75220](https://sd.londonhds.nhs.uk/a/tickets/75220) | 🟡 Resolved pending release | `person`, `patient_opt_out` | `patient_address.postcode` | All | — |

  The `patient_opt_out` table is missing patient records that should exist with valid NHS numbers. Performing an anti-join between `patient_opt_out` and `person` for the South East London (SEL) region shows roughly 35,000 patients present in `person` who are absent from `patient_opt_out`.

  **Root Cause:** When a GP patient record contains NHS Number A, a PDS trace may resolve and return NHS Number B. National Data Opt-Out processing currently only checks NHS numbers supplied directly via GP records (NHS Number A) and omits distinct NHS numbers returned via PDS responses (NHS Number B).

  > [!WARNING]
  > **Workaround:** None currently available.

  **Resolution Plan:** The opt-out tracking model will be expanded to include PDS responses as a source so that the complete set of NHS numbers is evaluated.

  ---

  [↑ Back to top](#olids-known-issues)
</details>
<br>

### 🔵 Change Requests

> [!NOTE]
> **How GP2GP Record Transfers Differ by System:**
> 
> - **EMIS:** Records are **physically copied** from one EMIS instance to another.
> - **TPP:** Records are **made visible to** the receiving organisation.
>
> While both approaches produce duplicate copies of the same patient event in OLIDS, subtle structural differences affect how they must be deduplicated.
<br>

<details id="73481">
<summary><strong>🔵 73481: Unable to deduplicate EMIS GP2GP record shares</strong> (click to expand)</summary>
<br>

  | Ticket | Status | Affected Table(s) | Affected Column(s) | Source System(s) | GitHub |
  | :--- | :--- | :--- | :--- | :--- | :--- |
  | [73481](https://sd.londonhds.nhs.uk/a/tickets/73481) | 🔵 Change request | All tables | All | EMIS | — |

  South East London requires a reliable method to deduplicate records following a GP-to-GP (GP2GP) transfer. When a patient transfers from Practice A to Practice B, their observations and medications are cloned into Practice B's system. If both practices publish to the same subscriber, identical events appear from both publishers with little to distinguish them.

  While `source_extraction_date` can be used to prioritise the most recently extracted record, this becomes unreliable if the previous practice undergoes a bulk re-extraction (`rebulk`) that includes the departed patient—giving the older copy a newer extraction timestamp than the current practice's records.

  > [!TIP]
  > **Workaround:** Deduplicate EMIS GP2GP records on `(clinical_code, patient, effective_date)` using one of two approaches:
  >
  > - **Simple method:** Prioritise the row with the most recent `source_extraction_date`.
  > - **Complex method:** Join to `episode_of_care` and prioritise either the **arriving record** (publisher with the most recent patient registration date) or the **departing record** (publisher with the earliest patient registration date).

  ---

  [↑ Back to top](#olids-known-issues)
</details>
<br>


<details id="tpp-scr">
<summary><strong>🔵 tpp-scr: TPP shared care records included in GP extracts</strong> (click to expand)</summary>
<br>

  | Ticket | Status | Affected Table(s) | Affected Column(s) | Source System(s) | GitHub |
  | :--- | :--- | :--- | :--- | :--- | :--- |
  | *Pending* | 🔵 Change request | All tables | All | TPP | — |

  LDS extracts from TPP systems include **all** shared care records—records authored by one controller and made visible to another controller, which then publishes them to LDS.

  TPP distinguishes these records using two organisation fields across most tables:

  - `author_organisation_id`: The organisation that originally created the record.
  - `publisher_organisation_id`: The organisation that has visibility of the record and published it to LDS.

  For locally authored records, both IDs match. However, TPP supports patient transfers outside the national GP2GP framework by making departing patients' records visible to the receiving practice. When LDS extracts from both practices, duplicate records are ingested from both the former and current practices.

  > [!TIP]
  > **Workaround:** Exclude shared care records by filtering your queries to rows where `author_organisation_id = publisher_organisation_id`.

  ---

  [↑ Back to top](#olids-known-issues)
</details>
<br>

## 🟢 Resolved Issues

| ID | Status | Affected Table(s) / Column(s) | Summary | Date Identified | Date Resolved |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [74690](#74690) | 🟢 Fixed | `patient_opt_out` (`patient_instruction_state`) | Opt-out state format is inconsistent across categories | 2026-10-19 | 2026-12-16 |
| [86336](#86336) | ⭕ Accepted | `appointment` (`patient_id`) |  Orphaned patient_ids within appointment table | 2026-12-18 | 2026-12-18 |

<br>

### 🟢 Fixed issues

<details id="74690">
<summary><strong> 🟢 74690: Opt-out patient instruction state display is formatted inconsistently</strong> (click to expand)</summary>
<br>

| Ticket | Status | Affected Table(s) | Affected Column(s) | Source System(s) | GitHub |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [74690](https://sd.londonhds.nhs.uk/a/tickets/74690) | 🟢 Fixed | `patient_opt_out` | `patient_instruction_state` | All | — |

Patient instruction states were previously formatted inconsistently depending on the instruction category:

| Patient Instruction Category | `patient_instruction_state` |
| :--- | :--- |
| `National Data Opt-out` | `Opt-Out` |
| `LDOO Secondary Use` | `optout` |

**Root Cause:** Two upstream opt-out sources supplied different string formatting.

**Resolution:** The LDS Local Data Opt-Out service was updated to normalise incoming values to match the National Data Opt-Out format, and a manual patch was applied to historical records and source files. All instruction states now display consistently as `Opt-Out`, `Opt-In`, or `Unknown`.

</details>

### ⭕ Accepted issues

<details id="86336">
<summary><strong> ⭕ 86336: Orphaned `patient_id` values within appointment table</strong> (click to expand)</summary>
<br>

| Ticket | Status | Affected Table(s) | Affected Column(s) | Source System(s) | GitHub |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [86336](https://sd.londonhds.nhs.uk/a/tickets/86336) | ⭕ Accepted | `patient_opt_out` | `patient_instruction_state` | EMIS | — |

Primary Care data from EMIS includes a large number of historical appointments with a patient_id that cannot be found within the patient table

**Root Cause:** When supplying data to the London Data Service, EMIS includes all historical administrative data, including all appointment data. This table object is **not** limited to the normal "five years of deducted patients" rule. As a result it will include appointment records for patients who have long since left the practice, with a reference to the patient_id only. The `patient_id` itself will **not** be present within the `admin_patient` object as this is subjected to the "five years of deducted patients only" rule.

**Resolution:** This has been accepted by OneLondon as a known issue within EMIS data, as the choice is to either pre-filter the historical appointment data (which can be filtered out locally if preferred), or to leave the data in with this known limitation. The query below can be used to summarise the local impact.

```sql
--ENVIRONMENT CONTEXT
USE DATABASE <your_olids_schema>;
USE SCHEMA <your_olids_schema>;

--GET EVERY PRACTICES FIRST EXTRACTION DATE
WITH 
CTE_MIN_EXTRACT_DATE AS
(
    SELECT 
    PUBLISHER_ORGANISATION_CODE,
    MIN(SOURCE_EXTRACTION_DATE) AS _MIN_EXTRACT_DATE
    FROM APPOINTMENT
    GROUP BY  PUBLISHER_ORGANISATION_CODE
)

SELECT 

 --IF Appointment date is prior to the five year 'deducted patients included' window
 -- then we will still have the appointment, but are unlikely to have the patient record
 --IF the appointment date is after the five year 'deducted patients included' window
 -- then we should have the appointment and the patient record 
 CASE 
    WHEN TBL.START_DATE < MED._MIN_EXTRACT_DATE - INTERVAL '5' YEAR
        THEN 'BEYOND HISTORIC WINDOW'
    WHEN TBL.START_DATE >= MED._MIN_EXTRACT_DATE - INTERVAL '5' YEAR
        THEN 'WITHIN HISTORIC WINDOW'
    ELSE '??' END AS _START_DATE_GROUP
,COUNT(*) _VOLUME
FROM APPOINTMENT TBL
LEFT JOIN CTE_MIN_EXTRACT_DATE MED
    ON TBL.PUBLISHER_ORGANISATION_CODE = MED.PUBLISHER_ORGANISATION_CODE
WHERE 
-- Affects EMIS data only
TBL.LDS_SOURCE_DATASET = 'PRIMARY CARE EMIS'
AND 
-- Focussed on appointments with a populated patient ID
TBL.PATIENT_ID IS NOT NULL
AND
-- But the patient ID does not exist in our Patient table
NOT EXISTS
    (
    SELECT 1
    FROM OLIDS_FINAL.OLIDS_PSEUDO.PATIENT P
    WHERE TBL.PATIENT_ID = P.ID
    )
GROUP BY ALL
ORDER BY 1 DESC;
```

</details>

<br>

[↑ Back to top](#olids-known-issues)

