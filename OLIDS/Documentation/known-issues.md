# OLIDS Known Issues

This document tracks confirmed data transformation issues, data supplier issues, schema quirks, and pipeline limitations in the **OneLondon Integrated Data Set (OLIDS)**. Where possible these are supplied with recommended SQL workarounds for analysts.

> **Found a new issue?** Please check the table below first, then raise a report via [GitHub Issues](../../issues/new/choose).

## Contents

- [Status Legend](#status-legend)
- [Summary of Active Issues and Deviations](#summary-of-active-issues-and-deviations)
- [Detailed Issue Log](#detailed-issue-log)
  - [Open Issues](#open-issues)
  - [Pending Release](#pending-release)
  - [Change Requests](#change-requests)
- [Resolved Issues](#resolved-issues)

---

## Status Legend

| Symbol | Status | Meaning |
| :--- | :--- | :--- |
| 🔴 | Open | Active issue with no resolution date set yet. |
| 🟡 | Pending release | A fix exists and is awaiting deployment. |
| 🔵 | Change request | A behaviour/enhancement change has been requested, not a defect. |

---

## Summary of active issues and deviations

| ID | Status | Affected Table(s) / Column(s) | Summary | Date Identified |
| :--- | :--- | :--- | :--- | :--- |
| [INC-80279](#inc-80279-patients-with-no-national-opt-out-record) | 🔴Open | `observation` (`clinical_code`, `effective_date`) | Patients with no National Opt out record | 2026-11-17 |
| [INC-77864](#inc-77864-multiple-person_ids-with-the-same-sk_patient_id) | 🔴Open | `patient_address` (`lsoa_2011_code`) | Multiple PERSON_IDs with the same SK_PATIENT_ID | 2026-11-06 |
| [SR-75269](#sr-75269-personlds_is_deleted-set-to-true-even-though-related-patient-is-not-deleted) | 🟡Pending release | `person` (`lds_is_deleted`) | PERSON.LDS_IS_DELETED set to true even though related patient is not deleted | 2026-10-23 |
| [INC-75250](#inc-75250-not-all-patient_address-postcodes-have-a-related-lsoa-pseudonymised) | 🔴Open | `patient_address` (`postcode`) | Not all patient addresses have a related LSOA | 2026-10-23 |
| [INC-75220](#inc-75220-opt-out-table-does-not-include-pds-responses) | 🟡Pending release | `patient_opt_out` | opt-out tracking does not include unique PDS responses | 2026-10-23 |
| [SR-74690](#sr-74690-opt-out-patient-instruction-state-display-is-formatted-inconsistently) | 🔴Open | `patient_opt_out` (`patient_instruction_state`) | opt-out state format is inconsistent across categories | 2026-10-19 |
| [INC-73984](#inc-73984-pds-responses-produce-updated-addresses-for-deducted-patients) | 🔴Open | `person` (address fields) | person addresses include current addresses for deducted patients | 2026-10-09 |
| [INC-73481](#inc-73481-unable-to-deduplicate-emis-gp2gp-record-shares) | 🔵Change Request | multiple event tables | Unable to deduplicate EMIS GP2GP record shares | 2026-10-05 |

---

## Detailed Issue Log

### Open Issues

#### [INC-80279: Patients with no National Opt out record](https://sd.londonhds.nhs.uk/a/tickets/80279)

* **Status:** 🔴 Open
* **Affected Table(s):** `national_data_opt_out`
* **Affected Column(s):** n/a
* **Source System(s):** All
* **GitHub Issue:**

##### Description & Impact

A number of patients exist within the OLIDS.patient object who do not have an associated national data opt-out record.

National opt-out tracking is handled by way of a request of the NHS number supplied by the clinical system. IF this is an invalid, empty or incomplete value then no tracking will be possible - but no information is available in the pseudonymised patient object to distinguish between patient records supplied with a complete and valid NHS number, and those with issues or errors.

##### Recommended Workaround

none available

##### Resolution plan

We will be adding additional validation flags to the patient object that will display information on whether the supplied NHS number is complete, valid and unlikely to be a test number.

[↑ Back to top](#olids-known-issues)

---

#### [INC-77864: Multiple PERSON_IDs with the same SK_PATIENT_ID](https://sd.londonhds.nhs.uk/a/tickets/77864)

* **Status:** 🔴 Open
* **Affected Table(s):** `person`, `patient`
* **Affected Column(s):** `person.id`, `patient.sk_patient_id`
* **Source System(s):** All
* **GitHub Issue:**

##### Description & Impact

The SK_Patient_id is keyed against the supplied NHS number from the patient record, however the person id is a resolved person from PDS searches. As such it is possible for two or more distinct patient records - each with a different `patient.sk_patient_id` - to result in a match to the same `person.id`

Additionally, patient records are present within the supplier datasets that are not flagged as test cases, but their nhs-numbers and patient names both strongly indicate that they are test patients added to the system.

These test-patient nhs-numbers can all link to the same unresolved or resolved person id, depending upon the matching output or stub-record output where different test patients share similar attributes.

##### Recommended Workaround

none available

[↑ Back to top](#olids-known-issues)

---

#### [INC-75250: Not all PATIENT_ADDRESS postcodes have a related LSOA (pseudonymised)](https://sd.londonhds.nhs.uk/a/tickets/75250)

* **Status:** 🔴 Open
* **Affected Table(s):** `patient_address`, `patient_uprn`
* **Affected Column(s):** `patient_address.postcode`
* **Source System(s):** All
* **GitHub Issue:**

##### Description & Impact

A large number of patients have been identified without a Lower Super Output Area (LSOA). It is currently not possible to determine if this number is due to the supplied data containing incomplete or invalid postcode information.

##### Recommended Workaround

no workaround possible.

[↑ Back to top](#olids-known-issues)

---

#### [SR-74690: Opt out patient instruction state display is formatted inconsistently](https://sd.londonhds.nhs.uk/a/tickets/74690)

* **Status:** 🔴 Open
* **Affected Table(s):** `patient_opt_out`
* **Affected Column(s):** `patient_instruction_state`
* **Source System(s):** All
* **GitHub Issue:**

##### Description & Impact

Patient instruction states are presented in different ways depending upon the patient instruction category:

| Patient instruction category | patient instruction state |
| :--- | :--- |
| `National Data Opt-out` | `Opt-Out` |
| `LDOO Secondary Use` | `optout` |

##### Root Cause

Two different opt-out sources are presenting their formatting differently. A request has been raised with the LDS Local Data Opt-Out function to normalise the presentation to match the National Data Opt Out format.

##### Recommended Workaround

Please use both formats in queries where required.

[↑ Back to top](#olids-known-issues)

---

#### [INC-73984: PDS responses produce updated addresses for deducted patients](https://sd.londonhds.nhs.uk/a/tickets/73984)

* **Status:** 🔴 Open
* **Affected Table(s):** `person`
* **Affected Column(s):** multiple address fields
* **Source System(s):** All
* **GitHub Issue:**

##### Description & Impact

It has been noted that the London Data Service will initiate a PDS trace for all patient records that are extracted from publishers, including for patients who have been deducted for some time. PDS can only provide a current state response. Therefore in the scenario where a bulk extract from a publisher includes a patient who was deducted some time ago, LDS will initiate a PDS request that will respond with the patients **current** address, which may differ to the address known to the publisher when they were deducted.

##### Recommended Workaround

Users are advised to use the `patient_address` address fields, rather than the PDS response address fields to limit their information to the addresses known to publishers.

[↑ Back to top](#olids-known-issues)

---

### Pending Release

#### [SR-75269: PERSON.LDS_IS_DELETED set to true even though related patient is not deleted](https://sd.londonhds.nhs.uk/a/tickets/75269)

* **Status:** 🟡 Resolved pending release
* **Affected Table(s):** `person`, `patient`
* **Affected Column(s):** `person.lds_is_deleted`, `patient.lds_is_deleted`
* **Source System(s):** All
* **GitHub Issue:**

##### Description & Impact

The deleted status of a person entity takes the deleted status of the latest arriving related patient record. This can lead to a situation where two or more patients with a relation to the same person will toggle the deleted status of their related person off, even though the other related patient remains active.

##### Recommended Workaround

Ignore the column `PERSON.LDS_IS_DELETED`. Instead use the min of the `PATIENT.LDS_IS_DELETED` for related patients.

[↑ Back to top](#olids-known-issues)

---

#### [INC-75220: Opt out table does not include PDS responses](https://sd.londonhds.nhs.uk/a/tickets/75220)

* **Status:** 🟡 Resolved pending release
* **Affected Table(s):** `person`, `patient_opt_out`
* **Affected Column(s):** `patient_address.postcode`
* **Source System(s):** All
* **GitHub Issue:**

##### Description & Impact

The patient opt out table is missing patient records that should exist / have valid NHS numbers. Doing an antijoin between the optout table and the person table available to the SEL region shows about 35k patients are present in the PERSON table but not present in the OPT OUT table.

##### Root Cause

There exists a scenario where the GP patient record has NHS number A, which is traced and returns NHS number B.
National Data Opt Outs only consider the set of NHS numbers supplied with GP records, and so will only pull in NHS number A
any distinct NHS numbers returned by PDS responses, such as NHS number B, would not be tracked for opt-out status.

##### Recommended Workaround

no workaround possible.

##### Planned resolution

The model that pulls together the list of NHS numbers to be tracked for national data opt-out status will be expanded to include PDS responses as a source. This will ensure that the full set of NHS numbers will be considered for their opt-out status.

[↑ Back to top](#olids-known-issues)

---

### Change Requests

#### [INC-73481: Unable to deduplicate EMIS GP2GP record shares](https://sd.londonhds.nhs.uk/a/tickets/73481)

* **Status:** 🔵 Change Request
* **Affected Table(s):** All tables
* **Affected Column(s):** All
* **Source System(s):** EMIS
* **GitHub Issue:**

##### Description & Impact

> [!NOTE]
> GP to GP (GP2GP) record transfers are handled differently between EMIS and TPP systems.
> 
> - Within EMIS the records are **phyiscally copied** from one instance of EMIS to another.
> - Within TPP the records are **made visible to** the recieving organisation
>
> These different approaches generally result in the same effect - two or more copies of the same event for the same patient - but there are sutble differences in how this is presented within the OLIDS data

South East London desire to deduplicate records where a GP-to-GP (GP2GP) record transfer has occurred. For example a patient leaving practice A and transferring to practice B should have all of their observations and medications cloned into the system for practice B. If both practices are publishers to the same subscriber, then the subscriber will see the same observations from both publishers relating to the same patient. Other than the different publisher information, there is little to distinguish between them.

An additional complication is that although the `source_extraction_date` can be used to deduplicate and prioritise the most recently extracted case for the patient event, this can be misleading where the previous practice is rebulked and the patient falls within their scope for rebulks. In those cases the `source_extraction_date` would be a newer date than the delta (or bulk) that the patients new practice reports.

##### Recommended Workaround

Users are advised to use one of two methods to deduplicate records from EMIS GP2GP transfers

- **simple method:** deduplicate on the clinical code, patient and effective date, priotiising the most recent `source_extraction_date`
- **complex method:** deduplicate on the clinical code, patient, and effective date, prioritising either:
  - **the arriving record copy:** the publisher with whom the patient has the most recent registration date under the `episode_of_care`
  - **the departing record copy:** the publisher with whom the patient had the earliest registration date under the `episode_of_care`

[↑ Back to top](#olids-known-issues)

#### TPP shared care records included in GP extracts

* **Status:** 🔵 Change Request
* **Affected Table(s):** All tables
* **Affected Column(s):** All
* **Source System(s):** TPP
* **GitHub Issue:**

##### Description & Impact

> [!NOTE]
> GP to GP (GP2GP) record transfers are handled differently between EMIS and TPP systems.
> 
> - Within EMIS the records are **phyiscally copied** from one instance of EMIS to another.
> - Within TPP the records are **made visible to** the recieving organisation
>
> These different approaches generally result in the same effect - two or more copies of the same event for the same patient - but there are sutble differences in how this is presented within the OLIDS data

London Data Services extracts from TPP systems include **all** shared care records. These are records 'authored' by one controller and made visible to another controller who then publishes the record to LDS as a processor to share with subscribers.

TPP provides the means to distinguish these shared care records by providing two or more organisation fields within most tables:

- A code representing the authoring organisation, which we map to `author_organisation_id`. This is the organisation who originally created the record. For example this may be a GP practice who created an observation event, and then subsequently made the record visible to another GP practice when the patient was transferred to that practice.
- A code representing the 'visible to' organisation, which we map to `publisher_organisation_id`. This is the organisation who through their visibility of the record has published the record to LDS. 

The majority of records for most publishes will be cases where the publisher and author are the same organisation. These cases are not shared care records, and are records locally authored and published by the same organisation.

TPP supports GP-to-GP record transfer outside of the national "GP2GP" framework by leveraging this shared care record feature within the TPP system. If a patient is leaving one TPP practice and joining another, then the departing practice can simply make all the patients records visible to the recieving practice, thereby not requiring the GP2GP record transfer service.

However this means that in scenarios when LDS extracts records from both practices, we will be in receipt of both sets of records from the former and current practices of the patient.

##### Recommended Workaround

Users may wish to exclude shared care records by filtering to cases where both the authoring and publishing organisation are the same ID.

[↑ Back to top](#olids-known-issues)

---

## Resolved Issues

| ID | Affected Table(s) | Summary | Resolution | Date Resolved |
| :--- | :--- | :--- | :--- | :--- |

_No issues have been resolved and documented yet. Once an issue listed above is fixed and deployed, move its row here and add its resolution details._

[↑ Back to top](#olids-known-issues)
