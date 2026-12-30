# Medicus to OLIDS: transform guide and column mapping

Draft, 30 December 2026. It assumes each Medicus table is already ingested and sequenced as an SCD2-like table.

Contents:

- [Medicus to OLIDS: transform guide and column mapping](#medicus-to-olids-transform-guide-and-column-mapping)
  - [Basis](#basis)
  - [1. Table routing](#1-table-routing)
  - [2. Sequenced layer prerequisites](#2-sequenced-layer-prerequisites)
  - [3. Transform conventions](#3-transform-conventions)
  - [4. Concepts](#4-concepts)
  - [5. Decisions needed](#5-decisions-needed)
  - [6. Profile before building](#6-profile-before-building)
  - [7. Suggested build order](#7-suggested-build-order)
  - [8. Column mapping](#8-column-mapping)
    - [Organisation](#organisation)
    - [Location](#location)
    - [Practitioner](#practitioner)
    - [Practitioner\_In\_Role](#practitioner_in_role)
    - [Patient](#patient)
    - [Patient\_Person](#patient_person)
    - [Patient\_Address](#patient_address)
    - [Patient\_Contact](#patient_contact)
    - [Episode\_Of\_Care](#episode_of_care)
    - [Encounter](#encounter)
    - [Observation](#observation)
    - [Allergy\_Intolerance](#allergy_intolerance)
    - [Medication\_Statement](#medication_statement)
    - [Medication\_Order](#medication_order)
    - [Referral\_Request](#referral_request)
    - [Appointment](#appointment)
    - [Appointment\_Practitioner](#appointment_practitioner)
    - [Schedule](#schedule)
    - [Schedule\_Practitioner](#schedule_practitioner)
  - [Medicus data with no OLIDS home](#medicus-data-with-no-olids-home)


## Basis

- OLIDS columns come from `NHSISL/Datasets`, `OLIDS/Documentation/Schema`.
- Conventions come from the current `TPP_OLIDS` and `EMIS_OLIDS` projects.
- Medicus columns come from the published extract schema.
- Nothing here has been verified using real Medicus data.

## 1. Table routing

| Medicus table | OLIDS target | Notes |
|---|---|---|
| `patient` | Patient, Patient_Person, Patient_Address, Patient_Contact | Contacts are unpivoted |
| `patient_registration` | Episode_Of_Care | |
| `coded_entry` | Observation, Allergy_Intolerance | Routed by `entity_type`; also feeds Referral_Request and ethnicity |
| `prescription` | Medication_Statement | |
| `prescription_issue` | Medication_Order | |
| `outbound_referral` | Referral_Request | |
| `appointment` | Appointment, Appointment_Practitioner | |
| `appointment_practitioner` | Appointment_Practitioner, Schedule_Practitioner | Held per session, not per appointment |
| `appointment_container` | Schedule | No start or end of its own |
| `scheduled_activity` | Schedule (start and end only) | |
| `appointment_type` | Appointment (name) | |
| `encounter` | Encounter | |
| `site` | Location | |
| `staff`, `staff_professional_identifier` | Practitioner | |
| `job_role`, `job_role_assignment` | Practitioner_In_Role | |
| `commissioned_service` | Organisation (commissioner codes and names) | |
| `appointment_service`, `room`, `clinical_case`, `clinical_case_type`, `team`, `team_membership` | None | Keep in the sequenced layer |

**OLIDS tables with no direct Medicus feed**

| OLIDS table | Why |
|---|---|
| Diagnostic_Order, Procedure_Request | No request record type in the extract (see decision 3) |
| Flag, Location_Contact | No source data |
| Person, PDS_Request, UPRN_Request, Patient_UPRN, Patient_Age_Flags, National_Data_Opt_Out | Produced by shared or derived processes. Add Medicus patients to their inputs |
| Concept, Concept_Map | Extended with Medicus codes (section 4) |

## 2. Sequenced layer prerequisites

One `PC_Medicus_<Table>_Sequenced` model per table, following the TPP pattern.

1. **Practice code.** Capture `ODS_CODE` from the CSV name `{odsCode}-<table>.csv`. No row carries it reliably, and every ID and organisation column depends on it.
2. **Extract time.** Make the extract definition put a run date and time in the ZIP name. It drives version order and `SOURCE_EXTRACTION_DATE`.
3. **Keys.**
   1. `LDS_BUSINESS_ID` = hash of `id` + `ODS_CODE`. 
   2. `LDS_SOURCE_RECORD_ID` = hash of `id` + `ODS_CODE` + `file_row_number` + `file_path`. Include `id` in every extract query.
4. **Deletes.** `change_type = 'removed'` sets `LDS_IS_DELETED`. Full files have no `change_type`, so default it to false. Check whether removed rows arrive with all their columns; if not, carry the last known values forward.
5. **Re-issued full extracts.** A new extract definition version sends a full file. Rows missing from it get no `removed` marker, so compare and mark them deleted.
6. **Scheduled activity.** Rows that age out of the six-month window are not deletions. Never infer deletes for them.
7. **Types.** Cast from VARCHAR here. Turn empty strings into NULL.

## 3. Transform conventions

- Select `IS_LATEST = true` from every sequenced input, including lookups.
- Pass `LDS_IS_DELETED` through to the output, as TPP does. Exclude deleted rows from aggregates and lookups (latest issue, session times, ethnicity).
- Reduce any one-to-many input to one row before joining.
- Test that `ID` is unique in every output.

Shorthand used in the tables:

| Shorthand | Meaning |
|---|---|
| `bk(T, k)` | `OLIDS_Share.get_businessid_2input('Medicus_T', k, 'ODS_CODE')` |
| `org(ods)` | `OLIDS_Share.get_businessid_1input('Medicus_Organisation', ods)` |
| `prac()` | `bk('Staff', value)` when the identifier type is `medicus-staff-id`, else NULL |
| `con(system, code)` | `OLIDS_Share.get_concept_business_id(system, code, 'TRUE')` |

A foreign key must use the same `bk()` name as the table it points to.

## 4. Concepts

- SNOMED codes use system `snomed_info_sct`, as TPP and EMIS do.
- New local code systems need rows in `Concept` and maps to SNOMED in `Concept_Map`: `Medicus_Gender_cs`, `Medicus_AddressType_cs`, `Medicus_ContactType_cs`, `Medicus_RegistrationType_cs`, `Medicus_RegistrationStatus_cs`, `Medicus_Episodicity_cs`, `Medicus_PrescriptionType_cs`, `Medicus_ReferralPriority_cs`, `Medicus_AppointmentStatus_cs`, `Medicus_ContactMode_cs`.
- Add Medicus SNOMED codes (clinical, units, specialty, encounter type, dm+d products) to the concept build so their IDs resolve.

## 5. Decisions needed

| # | Question | Suggested position |
|---|---|---|
| 1 | OLIDS has no column for result comparators or reference ranges. A result of "<5" would read as 5 | Request new columns. Until then put the comparator in `RESULT_TEXT` and tell consumers |
| 2 | Do `medication-statement` coded entries have a matching `prescription` row? | Check. If not, union them into Medication_Statement, or they are lost |
| 3 | Can requests (tests, procedures) be told apart in `coded_entry`? | Profile codes. Leave both tables empty until a rule is agreed |
| 4 | Referral_Request has no confidentiality column, and the encounter flag misses part-confidential consultations | Take to IG before sharing. Options: a schema change, or suppress those rows |
| 5 | Should `investigation-group` rows be parents of their results? | Profile whether any key links them. The extract documents none for this |
| 6 | `clinical_sex` is sex at birth, falling back to gender identity | Map to gender and document the difference |
| 7 | Home address and contacts have no history or dates in the source | Build from all SCD2 versions, with start and end from version times and a value hash in the ID |
| 8 | Do `outbound-referral` coded entries always have an `outbound_referral` row? | Check. Send any orphans to Observation |

The only current OLIDS filtering rule excludes PDS-sensitive patients. Medicus patients need to go through the same PDS trace and filter. `IS_SPINE_SENSITIVE` has no source in the extract.

## 6. Profile before building

- The `{name}` values in `coded_entry.id`, to pick the primary row for allergies and immunisations.
- How blood pressure arrives: one row with two values (assumed here) or separate rows.
- Which identifier types actually appear for practitioners and organisations. Anything other than `medicus-staff-id` leaves `PRACTITIONER_ID` empty.
- Real values of `status`, `registration_type`, `issue_method` and `delivery_mode`.

## 7. Suggested build order

1. Sequenced models.
2. Organisation, Location, Practitioner, Practitioner_In_Role.
3. Patient, Patient_Person, Person inputs, address, contact, Episode_Of_Care.
4. Concept and Concept_Map additions.
5. Encounter, Observation, Allergy_Intolerance, medication, referral.
6. Schedule, Appointment, practitioner links.

## 8. Column mapping

**Blood pressure.** The extract gives one code with two values, so both OLIDS rows would carry the same concept. Agree separate systolic and diastolic codes. The row IDs are `bk('CodedEntry', care_record_id || '|systolic')` and `bk('CodedEntry', care_record_id || '|diastolic')`.

### Organisation

**Driver:** distinct ODS codes. One row per ODS code seen: file names, `patient.registered_gp_ods_code`, coded-entry, referral and commissioned-service organisation identifiers of type `nhs-england-ods-code`.

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | ODS code | `org(ods)` |
| `LDS_SOURCE_RECORD_ID` | ODS code + extract | record id macro on the row that introduced the code |
| `ORGANISATION_CODE` | ODS code | direct |
| `ASSIGNING_AUTHORITY_CODE` | constant | `'ODS'` |
| `NAME` | `coded_entry.organisation_name`, `outbound_referral.referred_to_organisation_name`, `commissioned_service.commissioning_organisation_name` | latest non-null name; better from ODS reference data |
| `PRIMARY_LOCATION_TYPE_SOURCE_CONCEPT_ID` | - | NULL (take from ODS reference data) |
| `TYPE_DESCRIPTION` | - | NULL (take from ODS reference data) |
| `POSTCODE` | - | NULL (take from ODS reference data) |
| `PARENT_ORGANISATION_ID` | - | NULL (take from ODS reference data) |
| `OPEN_DATE` | - | NULL (take from ODS reference data) |
| `CLOSE_DATE` | - | NULL (take from ODS reference data) |
| `IS_OBSOLETE` | constant | `false` |
| `LDS_IS_DELETED` | constant | `false` |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Location

**Driver:** `site`. One row per site. `room` has no OLIDS target.

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `site.id` | `bk('Site', id)` |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `NAME` | `site.name` | direct |
| `LOCATION_TYPE_SOURCE_CONCEPT_ID` | - | NULL (no Medicus source) |
| `TYPE_DESCRIPTION` | - | NULL (no Medicus source) |
| `IS_PRIMARY_LOCATION` | - | NULL (no Medicus source) |
| `HOUSE_NAME` | - | NULL (no Medicus source) |
| `HOUSE_NUMBER` | - | NULL (no Medicus source) |
| `HOUSE_NAME_FLAT_NUMBER` | - | NULL (no Medicus source) |
| `STREET` | - | NULL (no Medicus source) |
| `ADDRESS_LINE_1` | - | NULL (no Medicus source) |
| `ADDRESS_LINE_2` | - | NULL (no Medicus source) |
| `ADDRESS_LINE_3` | - | NULL (no Medicus source) |
| `ADDRESS_LINE_4` | - | NULL (no Medicus source) |
| `POSTCODE` | - | NULL (no Medicus source) |
| `MANAGING_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `OPEN_DATE` | - | NULL (no Medicus source) |
| `CLOSE_DATE` | - | NULL (no Medicus source) |
| `IS_OBSOLETE` | constant | `false` |
| `LDS_IS_DELETED` | `change_type` | from the sequenced model |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Practitioner

**Driver:** `staff`. One row per staff member. Pre-aggregate identifiers to one GMC number per person before joining.

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `staff.id` | `bk('Staff', id)` |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `PUBLISHER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `AUTHOR_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `GMC_CODE` | `staff_professional_identifier.value` | where `type = 'gb-gmc-number'`; pick one deterministically |
| `TITLE` | - | NULL (name is not split) |
| `FIRST_NAME` | - | NULL (name is not split) |
| `SURNAME` | - | NULL (name is not split) |
| `NAME` | `staff.name` | direct |
| `IS_OBSOLETE` | `staff.status` | `status = 'archived'` |
| `LDS_IS_DELETED` | `change_type` | from the sequenced model |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Practitioner_In_Role

**Driver:** `job_role_assignment` + `job_role`. One row per assignment.

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `job_role_assignment.id` | `bk('JobRoleAssignment', id)` |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `PUBLISHER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `AUTHOR_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `PRACTITIONER_ID` | `job_role_assignment.staff_id` | `bk('Staff', staff_id)` |
| `EMPLOYER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `ROLE_CODE` | `job_role.gp_connect_role` | join on `job_role_assignment.job_role_id` |
| `ROLE` | `job_role.name` | direct |
| `DATE_EMPLOYMENT_START` | - | NULL (no Medicus source) |
| `DATE_EMPLOYMENT_END` | - | NULL (no Medicus source) |
| `LDS_IS_DELETED` | `change_type` | from the sequenced model |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Patient

**Driver:** `patient`. One row per patient per practice.

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `patient.id` | `bk('Patient', id)` |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `PERSON_ID` | Patient_Person | join on PATIENT_ID |
| `PUBLISHER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `PROVIDER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `AUTHOR_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `REGISTERED_PRACTICE_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)`, as TPP does; use `patient.registered_gp_ods_code` (PDS) as a DQ check |
| `LOCAL_PATIENT_ID` | `patient.id` | cast to VARCHAR; no practice-facing number is extracted |
| `NHS_NUMBER` | `patient.nhs_number` | trim, empty to NULL |
| `IS_NHS_NUMBER_POPULATED` | `patient.nhs_number` | shared NHS number validation macros |
| `IS_NHS_NUMBER_VALID_FORMAT` | `patient.nhs_number` | shared NHS number validation macros |
| `IS_NHS_NUMBER_CHECKSUM_VALID` | `patient.nhs_number` | shared NHS number validation macros |
| `IS_NHS_NUMBER_LEGACY_FORMAT` | `patient.nhs_number` | shared NHS number validation macros |
| `IS_NHS_NUMBER_LIKELY_TEST` | `patient.nhs_number` | shared NHS number validation macros |
| `SK_PATIENT_ID` | `patient.nhs_number` | `lds_rainbow_pseudo_join` |
| `TITLE` | `patient.official_name_prefix` | direct |
| `FIRST_NAME` | `patient.official_given_name` | direct |
| `MIDDLE_NAME` | - | NULL (no Medicus source) |
| `LAST_NAME` | `patient.official_family_name` | direct |
| `GENDER_SOURCE_CONCEPT_ID` | `patient.clinical_sex` | `con('Medicus_Gender_cs', clinical_sex)`; see decision 6 |
| `ETHNICITY_SOURCE_CONCEPT_ID` | `coded_entry.code` | latest ethnicity code per patient, via an equivalent of the TPP `Ethnicity` models |
| `BIRTH_DATE` | `patient.date_of_birth` | cast to date |
| `BIRTH_YEAR` | `patient.date_of_birth` | date part year |
| `BIRTH_MONTH` | `patient.date_of_birth` | date part month |
| `BIRTH_WEEK_ISO` | `patient.date_of_birth` | date part week_iso |
| `BIRTH_DAY` | `patient.date_of_birth` | date part day |
| `DEATH_DATE` | `patient.date_of_death` | cast; `patient.deceased` can be true with no date |
| `DEATH_YEAR` | `patient.date_of_death` | date part year |
| `DEATH_MONTH` | `patient.date_of_death` | date part month |
| `DEATH_WEEK_ISO` | `patient.date_of_death` | date part week_iso |
| `IS_CONFIDENTIAL` | constant | `false` |
| `IS_TEST_PATIENT` | `patient.is_test_patient` | boolean |
| `IS_SPINE_SENSITIVE` | constant | `false`; no source |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_IS_DELETED` | `change_type` | from the sequenced model |
| `PUBLISHER_ORGANISATION_CODE` | file ODS code | `ODS_CODE` |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Patient_Person

**Driver:** `patient`. One row per patient.

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `patient.id` | same as Patient.ID |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `PATIENT_ID` | `patient.id` | `bk('Patient', id)` |
| `PERSON_ID` | Person | `generate_person_business_id(nhs_number, patient bk, record id)`, inner join to Person |
| `LDS_BUSINESS_ID_PERSON` | as above | generated id |
| `LDS_SOURCE_RECORD_ID_PERSON` | Person | from the matched person |
| `GP_PRACTICE_CODE` | Person | from the matched person |
| `LDS_IS_DELETED` | `change_type` | from the sequenced model |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Patient_Address

**Driver:** `patient`. One row per patient with any address column populated. Home address only.

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `patient.id` | `bk('PatientAddress', id)`; this overwrites on change, see decision 7 |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `PATIENT_ID` | `patient_id` | `bk('Patient', patient_id)` |
| `PERSON_ID` | Patient_Person | join on PATIENT_ID |
| `PUBLISHER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `PROVIDER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `AUTHOR_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `IS_HOME_ADDRESS` | constant | `true` |
| `ADDRESS_TYPE_SOURCE_CONCEPT_ID` | constant | `con('Medicus_AddressType_cs', 'home')` |
| `ADDRESS_LINE_1` | `patient.home_address_line_1` | direct |
| `ADDRESS_LINE_2` | `patient.home_address_line_2` | direct |
| `ADDRESS_LINE_3` | `patient.home_address_line_3` | direct |
| `ADDRESS_LINE_4` | `patient.home_address_administrative_area` | direct |
| `CITY` | `patient.home_address_locality` | confirm locality holds the post town |
| `POSTCODE` | `patient.home_address_postal_code` | trim, upper |
| `START_DATE` | - | NULL (no Medicus source) |
| `END_DATE` | - | NULL (no Medicus source) |
| `LDS_IS_DELETED` | `change_type` | from the sequenced model |
| `PUBLISHER_ORGANISATION_CODE` | file ODS code | `ODS_CODE` |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Patient_Contact

**Driver:** `patient` unpivoted. Up to three rows per patient: email, home phone, mobile.

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `patient.id` + contact type | `bk('PatientContact', id \|\| '\|' \|\| type)` |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `PATIENT_ID` | `patient_id` | `bk('Patient', patient_id)` |
| `PERSON_ID` | Patient_Person | join on PATIENT_ID |
| `PUBLISHER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `PROVIDER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `AUTHOR_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `CONTACT_TYPE_SOURCE_CONCEPT_ID` | column name | `con('Medicus_ContactType_cs', type)` |
| `VALUE` | `patient.communication_email_address`, `patient.communication_home_phone_number`, `patient.communication_mobile_phone_number` | one per unpivoted row |
| `START_DATE` | - | NULL (no Medicus source) |
| `END_DATE` | - | NULL (no Medicus source) |
| `LDS_IS_DELETED` | `change_type` | from the sequenced model |
| `PUBLISHER_ORGANISATION_CODE` | file ODS code | `ODS_CODE` |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Episode_Of_Care

**Driver:** `patient_registration`. One row per registration.

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `patient_registration.id` | `bk('PatientRegistration', id)` |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `PATIENT_ID` | `patient_id` | `bk('Patient', patient_id)` |
| `PERSON_ID` | Patient_Person | join on PATIENT_ID |
| `PUBLISHER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `MANAGING_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `AUTHOR_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `MANAGING_ORGANISATION_CODE` | file ODS code | direct |
| `USUAL_GP_PRACTITIONER_IN_ROLE_ID` | `patient.named_gp_identifier_type`, `patient.named_gp_identifier_value` | `prac()` then pick that person's GP role; named GP may not equal usual GP |
| `EPISODE_OF_CARE_START_DATE` | `patient_registration.start_date` | direct |
| `EPISODE_OF_CARE_END_DATE` | `patient_registration.end_date` | direct |
| `TYPE` | `patient_registration.registration_type` | direct (column marked for removal) |
| `EPISODE_TYPE_SOURCE_CONCEPT_ID` | `patient_registration.registration_type` | `con('Medicus_RegistrationType_cs', ...)`; practices can add values |
| `STATUS` | `patient_registration.end_date` | `'Left'` if end date has passed, else `'Registered'` |
| `EPISODE_STATUS_SOURCE_CONCEPT_ID` | derived status | `con('Medicus_RegistrationStatus_cs', ...)` |
| `LDS_IS_DELETED` | `change_type` | from the sequenced model |
| `PUBLISHER_ORGANISATION_CODE` | file ODS code | `ODS_CODE` |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Encounter

**Driver:** `encounter`. One row per encounter.

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `encounter.id` | `bk('Encounter', id)` |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `PATIENT_ID` | `patient_id` | `bk('Patient', patient_id)` |
| `PERSON_ID` | Patient_Person | join on PATIENT_ID |
| `PUBLISHER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `PROVIDER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `AUTHOR_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `EPISODE_OF_CARE_ID` | `patient_registration.start_date`, `end_date` | range join on encounter date; keep one |
| `APPOINTMENT_ID` | `appointment.linked_encounter_id` | reverse lookup, one appointment per encounter |
| `PRACTITIONER_ID` | `encounter.responsible_practitioner_identifier_type`, `..._value` | `prac()` |
| `LOCATION` | `encounter.location_name` | direct |
| `ENCOUNTER_SOURCE_CONCEPT_ID` | `encounter.encounter_type_code` | `con('snomed_info_sct', code)` |
| `CLINICAL_EFFECTIVE_DATE_PRECISION_SOURCE_CONCEPT_ID` | - | NULL (no Medicus source) |
| `CONSULTATION_TYPE` | `encounter.encounter_type_description` | direct |
| `CLINICAL_EFFECTIVE_DATE` | `encounter.start_date` | direct |
| `DATE_RECORDED` | - | NULL (no created time on encounter) |
| `IS_CONFIDENTIAL` | `encounter.confidential_from_third_parties` | boolean; does not cover confidential topics |
| `AGE_AT_EVENT` | `patient.date_of_birth` + event date | `get_age_at_event_columns` |
| `AGE_AT_EVENT_BABY` | as above | as above |
| `AGE_AT_EVENT_NEONATE` | as above | as above |
| `TYPE` | - | NULL (no Medicus source) |
| `SUBTYPE` | - | NULL (no Medicus source) |
| `ADMISSION_METHOD` | - | NULL (no Medicus source) |
| `LDS_IS_DELETED` | `change_type` | from the sequenced model |
| `PUBLISHER_ORGANISATION_CODE` | file ODS code | `ODS_CODE` |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Observation

**Driver:** `coded_entry`. One row per `coded_entry.id`, excluding `entity_type` in allergy-intolerance, prescription, medication-statement, outbound-referral (they land elsewhere) and rows with no code. Blood pressures split in two.

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `coded_entry.care_record_id` / `id` | `bk('CodedEntry', care_record_id)` for the primary code row; secondary rows (e.g. immunisation product) use `id` |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `PATIENT_ID` | `patient_id` | `bk('Patient', patient_id)` |
| `PERSON_ID` | Patient_Person | join on PATIENT_ID |
| `PUBLISHER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `PROVIDER_ORGANISATION_ID` | `coded_entry.organisation_identifier_type`, `..._value` | `org(value)` when ODS type, else publisher |
| `AUTHOR_ORGANISATION_ID` | `coded_entry.organisation_identifier_type`, `..._value` | `org(value)` when ODS type, else publisher |
| `ENCOUNTER_ID` | `coded_entry.encounter_id` | `bk('Encounter', ...)` |
| `PRACTITIONER_ID` | `coded_entry.practitioner_identifier_type`, `..._value` | `prac()` |
| `PARENT_OBSERVATION_ID` | `coded_entry.parent_problem_id` | `bk('CodedEntry', parent_problem_id)`; matches the parent's primary row |
| `CLINICAL_EFFECTIVE_DATE` | `coded_entry.clinically_relevant_date` | direct |
| `CLINICAL_EFFECTIVE_DATE_PRECISION_SOURCE_CONCEPT_ID` | - | NULL (no Medicus source) |
| `RESULT_VALUE` | `coded_entry.value_1`, `value_2` | `try_cast` to float; BP: row 1 = value_1 (systolic), row 2 = value_2 (diastolic) |
| `RESULT_VALUE_UNITS_SOURCE_CONCEPT_ID` | `coded_entry.value_1_unit_code`, `value_2_unit_code` | `con('snomed_info_sct', code)` |
| `RESULT_DATE` | - | NULL (no Medicus source) |
| `RESULT_TEXT` | `coded_entry.value_1_comparator` | see decision 1: comparator has no typed column |
| `IS_PROBLEM` | `coded_entry.entity_type` | `= 'problem'` |
| `IS_REVIEW` | constant | `false` |
| `PROBLEM_END_DATE` | `coded_entry.end_date` | only when problem |
| `OBSERVATION_SOURCE_CONCEPT_ID` | `coded_entry.code` | `con('snomed_info_sct', code)` |
| `AGE_AT_EVENT` | `patient.date_of_birth` + event date | `get_age_at_event_columns` |
| `AGE_AT_EVENT_BABY` | as above | as above |
| `AGE_AT_EVENT_NEONATE` | as above | as above |
| `EPISODICITY_SOURCE_CONCEPT_ID` | `coded_entry.episode` | `con('Medicus_Episodicity_cs', episode)` |
| `IS_PRIMARY` | constant | `true` |
| `DATE_RECORDED` | `coded_entry.created_in_original_system_date_time`, `coded_entry.created_date_time` | coalesce in that order |
| `IS_PROBLEM_DELETED` | constant | `false` |
| `IS_CONFIDENTIAL` | `coded_entry.confidential_from_third_parties` | boolean |
| `LDS_IS_DELETED` | `change_type` | from the sequenced model |
| `PUBLISHER_ORGANISATION_CODE` | file ODS code | `ODS_CODE` |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Allergy_Intolerance

**Driver:** `coded_entry`. `entity_type = 'allergy-intolerance'`, collapsed to one row per `care_record_id` (code row plus substance row).

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `coded_entry.care_record_id` | `bk('CodedEntry', care_record_id)` |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `PATIENT_ID` | `patient_id` | `bk('Patient', patient_id)` |
| `PERSON_ID` | Patient_Person | join on PATIENT_ID |
| `PUBLISHER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `PROVIDER_ORGANISATION_ID` | `coded_entry.organisation_identifier_type`, `..._value` | `org(value)` when ODS type, else publisher |
| `AUTHOR_ORGANISATION_ID` | `coded_entry.organisation_identifier_type`, `..._value` | `org(value)` when ODS type, else publisher |
| `PRACTITIONER_ID` | `coded_entry.practitioner_identifier_type`, `..._value` | `prac()` |
| `ENCOUNTER_ID` | `coded_entry.encounter_id` | `bk('Encounter', ...)` |
| `CLINICAL_STATUS` | `coded_entry.status` | Active to `active`, Ended to `inactive` |
| `VERIFICATION_STATUS` | - | NULL (no Medicus source) |
| `CATEGORY` | - | NULL (no Medicus source) |
| `CLINICAL_EFFECTIVE_DATE` | `coded_entry.clinically_relevant_date` | direct |
| `CLINICAL_EFFECTIVE_DATE_PRECISION_SOURCE_CONCEPT_ID` | - | NULL (no Medicus source) |
| `IS_REVIEW` | constant | `false` |
| `MEDICATION_NAME` | `coded_entry.code_description` | from the substance row |
| `MULTI_LEX_ACTION` | - | NULL (no Medicus source) |
| `ALLERGY_INTOLERANCE_SOURCE_CONCEPT_ID` | `coded_entry.code` | `con('snomed_info_sct', code)` from the code row |
| `AGE_AT_EVENT` | `patient.date_of_birth` + event date | `get_age_at_event_columns` |
| `AGE_AT_EVENT_BABY` | as above | as above |
| `AGE_AT_EVENT_NEONATE` | as above | as above |
| `DATE_RECORDED` | `coded_entry.created_in_original_system_date_time`, `coded_entry.created_date_time` | coalesce in that order |
| `IS_CONFIDENTIAL` | `coded_entry.confidential_from_third_parties` | boolean |
| `LDS_IS_DELETED` | `change_type` | from the sequenced model |
| `PUBLISHER_ORGANISATION_CODE` | file ODS code | `ODS_CODE` |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Medication_Statement

**Driver:** `prescription`. One row per prescription. Latest issue joined for quantity and method (pre-aggregate).

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `prescription.id` | `bk('Prescription', id)` |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `PATIENT_ID` | `patient_id` | `bk('Patient', patient_id)` |
| `PERSON_ID` | Patient_Person | join on PATIENT_ID |
| `PUBLISHER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `PROVIDER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `AUTHOR_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `PRACTITIONER_ID` | `prescription.authorised_by_practitioner_identifier_type`, `..._value` | `prac()` |
| `ENCOUNTER_ID` | `prescription.encounter_id` | `bk('Encounter', ...)` |
| `OBSERVATION_ID` | - | NULL (no Medicus source) |
| `ALLERGY_INTOLERANCE_ID` | - | NULL (no Medicus source) |
| `DIAGNOSTIC_ORDER_ID` | - | NULL (no Medicus source) |
| `REFERRAL_REQUEST_ID` | - | NULL (no Medicus source) |
| `CLINICAL_EFFECTIVE_DATE` | `prescription.start_date`, `authorised_date` | coalesce |
| `CLINICAL_EFFECTIVE_DATE_PRECISION_SOURCE_CONCEPT_ID` | - | NULL (no Medicus source) |
| `CANCELLATION_DATE` | `prescription.discontinued_date` | direct |
| `CANCELLATION_DATE_DERIVED` | `prescription.discontinued_date` | follow the TPP derivation rule |
| `DOSE` | `prescription.dosage_instruction` | direct |
| `QUANTITY_VALUE_DESCRIPTION` | `prescription_issue.quantity_value`, `quantity_unit_description` | concatenate |
| `QUANTITY_VALUE` | `prescription_issue.quantity_value` | latest issue |
| `QUANTITY_UNIT` | `prescription_issue.quantity_unit_description` | latest issue |
| `AUTHORISATION_TYPE_SOURCE_CONCEPT_ID` | `prescription.type` | `con('Medicus_PrescriptionType_cs', type)` |
| `MEDICATION_NAME` | `prescription.product_description` | direct |
| `MEDICATION_STATEMENT_SOURCE_CONCEPT_ID` | `prescription.product_code` | `con('snomed_info_sct', product_code)` |
| `BNF_REFERENCE` | - | NULL (derive from dm+d later if needed) |
| `AGE_AT_EVENT` | `patient.date_of_birth` + event date | `get_age_at_event_columns` |
| `AGE_AT_EVENT_BABY` | as above | as above |
| `AGE_AT_EVENT_NEONATE` | as above | as above |
| `ISSUE_METHOD` | `prescription_issue.issue_method` | latest issue |
| `DATE_RECORDED` | `prescription.created_in_original_system_date_time`, `created_date_time` | coalesce |
| `IS_ACTIVE` | `prescription.status`, `discontinued_date` | status in authorised, reauthorised, requires-review and not discontinued |
| `IS_CONFIDENTIAL` | `prescription.confidential_from_third_parties` | boolean |
| `EXPIRY_DATE` | - | NULL (`expected_end_date` is a supply estimate) |
| `LDS_IS_DELETED` | `change_type` | from the sequenced model |
| `PUBLISHER_ORGANISATION_CODE` | file ODS code | `ODS_CODE` |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Medication_Order

**Driver:** `prescription_issue` + parent `prescription`. `issue_status = 'issued'`, one row per issue.

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `prescription_issue.id` | `bk('PrescriptionIssue', id)` |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `PATIENT_ID` | `patient_id` | `bk('Patient', patient_id)` |
| `PERSON_ID` | Patient_Person | join on PATIENT_ID |
| `PUBLISHER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `PROVIDER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `AUTHOR_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `MEDICATION_STATEMENT_ID` | `prescription_issue.prescription_id` | `bk('Prescription', ...)` |
| `ENCOUNTER_ID` | `prescription.encounter_id` | from the parent |
| `PRACTITIONER_ID` | `prescription_issue.issued_by_practitioner_identifier_type`, `..._value` | `prac()` |
| `OBSERVATION_ID` | - | NULL (no Medicus source) |
| `ALLERGY_INTOLERANCE_ID` | - | NULL (no Medicus source) |
| `DIAGNOSTIC_ORDER_ID` | - | NULL (no Medicus source) |
| `REFERRAL_REQUEST_ID` | - | NULL (no Medicus source) |
| `CLINICAL_EFFECTIVE_DATE` | `prescription_issue.issue_date` | direct |
| `CLINICAL_EFFECTIVE_DATE_PRECISION_SOURCE_CONCEPT_ID` | - | NULL (no Medicus source) |
| `DOSE` | `prescription.dosage_instruction` | from the parent |
| `QUANTITY_VALUE` | `prescription_issue.quantity_value` | cast to float |
| `QUANTITY_VALUE_DESCRIPTION` | `prescription_issue.quantity_value`, `quantity_unit_description` | concatenate |
| `QUANTITY_UNIT` | `prescription_issue.quantity_unit_description` | direct |
| `DURATION_DAYS` | `prescription_issue.expected_days_supply` | direct |
| `ESTIMATED_COST` | - | NULL (no Medicus source) |
| `MEDICATION_NAME` | `prescription_issue.product_description` | direct |
| `MEDICATION_ORDER_SOURCE_CONCEPT_ID` | `prescription_issue.product_code` | `con('snomed_info_sct', product_code)` |
| `BNF_REFERENCE` | - | NULL (no Medicus source) |
| `AGE_AT_EVENT` | `patient.date_of_birth` + event date | `get_age_at_event_columns` |
| `AGE_AT_EVENT_BABY` | as above | as above |
| `AGE_AT_EVENT_NEONATE` | as above | as above |
| `ISSUE_METHOD` | `prescription_issue.issue_method` | direct |
| `DATE_RECORDED` | `prescription_issue.created_date_time` | direct |
| `IS_CONFIDENTIAL` | `prescription_issue.confidential_from_third_parties` | boolean |
| `ISSUE_METHOD_DESCRIPTION` | `prescription_issue.issue_method` | seed lookup |
| `LDS_IS_DELETED` | `change_type` | from the sequenced model |
| `PUBLISHER_ORGANISATION_CODE` | file ODS code | `ODS_CODE` |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Referral_Request

**Driver:** `outbound_referral` + its coded entry. One row per referral. Reduce coded entry to the primary row per `care_record_id` first.

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `outbound_referral.id` | `bk('CodedEntry', id)`, consistent with other coded ids |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `PATIENT_ID` | `patient_id` | `bk('Patient', patient_id)` |
| `PERSON_ID` | Patient_Person | join on PATIENT_ID |
| `PUBLISHER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `AUTHOR_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `ENCOUNTER_ID` | `outbound_referral.encounter_id` | `bk('Encounter', ...)` |
| `PRACTITIONER_ID` | `coded_entry.practitioner_identifier_type`, `..._value` | `prac()` |
| `UNIQUE_BOOKING_REFERENCE_NUMBER` | `outbound_referral.unique_booking_reference_number` | direct |
| `CLINICAL_EFFECTIVE_DATE` | `outbound_referral.referral_date`, `coded_entry.clinically_relevant_date` | coalesce |
| `CLINICAL_EFFECTIVE_DATE_PRECISION_SOURCE_CONCEPT_ID` | - | NULL (no Medicus source) |
| `REQUESTER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `RECIPIENT_ORGANISATION_ID` | `outbound_referral.referred_to_organisation_identifier_type`, `..._value` | `org(value)` when ODS type; empty for e-RS |
| `REFERRAL_REQUEST_PRIORITY_SOURCE_CONCEPT_ID` | `outbound_referral.priority` | `con('Medicus_ReferralPriority_cs', priority)` |
| `REFERRAL_REQUEST_TYPE_SOURCE_CONCEPT_ID` | - | NULL (no Medicus source) |
| `REFERRAL_REQUEST_SPECIALTY_SOURCE_CONCEPT_ID` | `outbound_referral.clinical_specialty_code` | `con('snomed_info_sct', code)` |
| `MODE` | `outbound_referral.type` | manual, e-RS or BaRS |
| `IS_OUTGOING_REFERRAL` | constant | `true` |
| `IS_REVIEW` | constant | `false` |
| `REFERRAL_REQUEST_SOURCE_CONCEPT_ID` | `coded_entry.code` | `con('snomed_info_sct', code)` |
| `AGE_AT_EVENT` | `patient.date_of_birth` + event date | `get_age_at_event_columns` |
| `AGE_AT_EVENT_BABY` | as above | as above |
| `AGE_AT_EVENT_NEONATE` | as above | as above |
| `RECORDED_DATETIME` | `outbound_referral.created_in_original_system_date_time`, `created_date_time` | coalesce |
| `VALUE` | - | NULL (no Medicus source) |
| `LDS_IS_DELETED` | `change_type` | from the sequenced model |
| `PUBLISHER_ORGANISATION_CODE` | file ODS code | `ODS_CODE` |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Appointment

**Driver:** `appointment`. One row per appointment.

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `appointment.id` | `bk('Appointment', id)` |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `PATIENT_ID` | `patient_id` | `bk('Patient', patient_id)` |
| `PERSON_ID` | Patient_Person | join on PATIENT_ID |
| `PUBLISHER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `PROVIDER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `AUTHOR_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `SLOT_ID` | - | NULL (slots are not an OLIDS entity yet) |
| `PRACTITIONER_IN_ROLE_ID` | `appointment_practitioner`, `job_role_assignment` | only when the session has one practitioner with one role |
| `SCHEDULE_ID` | `appointment.appointment_container_id` | `bk('AppointmentContainer', ...)` |
| `START_DATE` | `appointment.intended_start_date_time` | direct |
| `PLANNED_DURATION_MINS` | `appointment.intended_duration_seconds` | / 60 |
| `ACTUAL_DURATION_MINS` | `encounter.actual_duration_seconds` | via `linked_encounter_id`, / 60 |
| `APPOINTMENT_STATUS_SOURCE_CONCEPT_ID` | `appointment.status` | `con('Medicus_AppointmentStatus_cs', status)` |
| `PATIENT_WAIT_MINS` | - | NULL (derivable; TPP leaves empty) |
| `PATIENT_DELAY_MINS` | - | NULL (derivable; TPP leaves empty) |
| `DATETIME_BOOKED` | `appointment.booked_date_time` | direct |
| `DATETIME_SENT_IN` | `appointment.arrived_date_time` | TPP parity; arrival is not strictly sent-in |
| `DATETIME_LEFT` | `encounter.end_date_time` | via `linked_encounter_id` |
| `CANCELLED_DATE` | `appointment.cancelled_date_time` | cast to the target VARCHAR |
| `APPOINTMENT_TYPE` | `appointment_type.name` | join on `appointment.appointment_type_id` |
| `AGE_AT_EVENT` | `patient.date_of_birth` + event date | `get_age_at_event_columns` |
| `AGE_AT_EVENT_BABY` | as above | as above |
| `AGE_AT_EVENT_NEONATE` | as above | as above |
| `BOOKING_METHOD_SOURCE_CONCEPT_ID` | - | NULL (no Medicus source) |
| `CONTACT_MODE_SOURCE_CONCEPT_ID` | `appointment.delivery_mode` | `con('Medicus_ContactMode_cs', delivery_mode)` |
| `IS_BLOCKED` | - | NULL (no Medicus source) |
| `NATIONAL_SLOT_CATEGORY_NAME` | `appointment.nhs_national_slot_type_category` | direct |
| `CONTEXT_TYPE` | `appointment.nhs_national_slot_type_category` | seed keyed on category, as the TPP slot mapping does |
| `SERVICE_SETTING` | `appointment.nhs_national_slot_type_category` | seed keyed on category, as the TPP slot mapping does |
| `NATIONAL_SLOT_CATEGORY_DESCRIPTION` | `appointment.nhs_national_slot_type_category` | seed keyed on category, as the TPP slot mapping does |
| `CSDS_CARE_CONTACT_IDENTIFIER` | - | NULL (no Medicus source) |
| `LDS_IS_DELETED` | `change_type` | from the sequenced model |
| `PUBLISHER_ORGANISATION_CODE` | file ODS code | `ODS_CODE` |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Appointment_Practitioner

**Driver:** `appointment` + `appointment_practitioner`. One row per appointment per practitioner on its session.

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `appointment.id` + `appointment_practitioner.id` | `bk('AppointmentPractitioner', appt \|\| '\|' \|\| ap)` |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `PATIENT_ID` | `patient_id` | `bk('Patient', patient_id)` |
| `PERSON_ID` | Patient_Person | join on PATIENT_ID |
| `PUBLISHER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `PROVIDER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `AUTHOR_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `APPOINTMENT_ID` | `appointment.id` | `bk('Appointment', id)` |
| `PRACTITIONER_ID` | `appointment_practitioner.practitioner_identifier_type`, `..._value` | `prac()`, joined on `appointment_container_id` |
| `LDS_SOURCE_RECORD_ID_PRACTITIONER` | `appointment_practitioner` | record id of that row |
| `LDS_IS_DELETED` | both sources | true if either is deleted |
| `PUBLISHER_ORGANISATION_CODE` | file ODS code | `ODS_CODE` |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Schedule

**Driver:** `appointment_container`. One row per session. Times come from `scheduled_activity`.

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `appointment_container.id` | `bk('AppointmentContainer', id)` |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `PUBLISHER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `PROVIDER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `AUTHOR_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `LOCATION_ID` | `appointment_container.site_id` | `bk('Site', ...)` |
| `LOCATION_NAME` | `site.name` | join |
| `PRACTITIONER_ID` | `appointment_practitioner` | only when the session has one practitioner |
| `START_DATETIME` | `scheduled_activity.start_date_time` | min per `appointment_container_id` |
| `END_DATETIME` | `scheduled_activity.end_date_time` | max per `appointment_container_id` |
| `TYPE` | - | NULL (no session type) |
| `NAME` | - | NULL (no session name) |
| `IS_PRIVATE` | constant | `false` |
| `LDS_IS_DELETED` | `change_type` | from the sequenced model |
| `PUBLISHER_ORGANISATION_CODE` | file ODS code | `ODS_CODE` |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

### Schedule_Practitioner

**Driver:** `appointment_practitioner`. One row per session practitioner.

| OLIDS column | Medicus source | Transform |
|---|---|---|
| `ID` | `appointment_practitioner.id` | `bk('SchedulePractitioner', id)` |
| `LDS_SOURCE_RECORD_ID` | driving row | `get_recordid_2input('Medicus_<Table>', 'ID', 'ODS_CODE')` |
| `PUBLISHER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `PROVIDER_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `AUTHOR_ORGANISATION_ID` | file ODS code | `org(ODS_CODE)` |
| `SCHEDULE_ID` | `appointment_practitioner.appointment_container_id` | `bk('AppointmentContainer', ...)` |
| `PRACTITIONER_ID` | `appointment_practitioner.practitioner_identifier_type`, `..._value` | `prac()` |
| `LDS_IS_DELETED` | `change_type` | from the sequenced model |
| `PUBLISHER_ORGANISATION_CODE` | file ODS code | `ODS_CODE` |
| `SOURCE_EXTRACTION_DATE` | ZIP name date | set at ingest |
| `LDS_SOURCE_DATASET` | constant | `'PRIMARY CARE MEDICUS'` |
| `LDS_TRANSFORM_DATETIME` | system | `current_timestamp` |

## Medicus data with no OLIDS home

Keep all of this in the sequenced layer so it can be mapped later.

| Medicus table | Columns not mapped |
|---|---|
| `patient` | `preferred_given_name`, `named_gp_name`, `home_address_country`, `guernsey_social_insurance_number` |
| `patient_registration` | `prescriptions_dispensed_by_practice`, `care_home_resident` |
| `coded_entry` | `clinically_relevant_time`, `care_record_sorting_date_time`, `value_1_unit_description`, `value_2_unit_description`, `body_site_code`, `body_site_description`, `route_code`, `route_description`, `batch_number`, `expiry_date`, `practitioner_name`, `performed_at_local_organisation`, `encounter_type_code`, `encounter_type_description`, `reference_range_lower_limit`, `reference_range_upper_limit`, `significance`, `clinical_case_id` |
| `prescription` | `authorised_by_practitioner_name`, `last_issue_date`, `review_date`, `clinical_case_id` |
| `prescription_issue` | `supply_end_date`, `quantity_unit_code`, `issued_by_practitioner_name`, `issued_by_organisation`, `issue_number`, `pharmacy_ods_code` |
| `outbound_referral` | `status`, `clinical_specialty_description`, `referred_to_service_name`, `referred_to_service_identifier_type`, `referred_to_service_identifier_value`, `referred_to_practitioner_name`, `referred_to_practitioner_identifier_type`, `referred_to_practitioner_identifier_value`, `confidential_from_third_parties` |
| `appointment` | `intended_end_date_time`, `rescheduled_date_time`, `clinical_case_id` |
| `appointment_practitioner` | `practitioner_name` |
| `appointment_container` | `room_id` |
| `appointment_service` | whole table |
| `appointment_type` | `appointment_service_id` |
| `room` | whole table |
| `clinical_case` | whole table |
| `clinical_case_type` | whole table |
| `encounter` | `start_time`, `responsible_practitioner_name`, `location_identifier_type`, `location_identifier_value` |
| `staff` | `gender` |
| `job_role` | `status`, `locum_staff`, `gpad_healthcare_professional_type` |
| `team` | whole table |
| `team_membership` | whole table |
| `commissioned_service` | `name`, `service_identifier` |
| `scheduled_activity` | `type`, `appointment_type_id`, `staff_id`, `nhs_national_slot_type_category`, `room_id`, `site_id`, `duration_seconds` |