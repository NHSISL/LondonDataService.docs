# Medicus bulk extract: schema

This is a condensed reference in our own words, the original reference material published by Medicus remains authoritative: [https://build.medicus.health/bulk-data-extracts/schema/](https://build.medicus.health/bulk-data-extracts/schema/)

Last updated: 30th December 2026

Contents:

- [Medicus bulk extract: schema](#medicus-bulk-extract-schema)
  - [Files and format](#files-and-format)
  - [Delta behaviour](#delta-behaviour)
  - [Common conventions](#common-conventions)
  - [Identifiable data: columns to tag](#identifiable-data-columns-to-tag)
    - [Patient data](#patient-data)
    - [Staff data: excluded](#staff-data-excluded)
  - [patient](#patient)
  - [patient-registration](#patient-registration)
  - [coded-entry](#coded-entry)
  - [prescription](#prescription)
  - [prescription-issue](#prescription-issue)
  - [outbound-referral](#outbound-referral)
  - [appointment](#appointment)
  - [appointment-practitioner](#appointment-practitioner)
  - [appointment-container](#appointment-container)
  - [appointment-service](#appointment-service)
  - [appointment-type](#appointment-type)
  - [site](#site)
  - [room](#room)
  - [clinical-case](#clinical-case)
  - [clinical-case-type](#clinical-case-type)
  - [encounter](#encounter)
  - [staff](#staff)
  - [staff-professional-identifier](#staff-professional-identifier)
  - [job-role](#job-role)
  - [job-role-assignment](#job-role-assignment)
  - [team](#team)
  - [team-membership](#team-membership)
  - [commissioned-service](#commissioned-service)
  - [scheduled-activity](#scheduled-activity)


## Files and format

- One run gives one ZIP, with one CSV per table named `{odsCode}-<table>.csv`.
- ZIP name: `full-` or `delta-`, then the name set by the extract definition (which can include ODS code and run date).
- CSV: RFC 4180, comma-separated, double-quote enclosure (doubled to escape), `\n` line endings, header row. Backslash is not an escape.
- Strings have no maximum length, so use unbounded text types.
- Encrypted ZIPs gain `.gpg`. Unencrypted ZIPs sent over MESH are base64-encoded and gain `.b64`.

## Delta behaviour

- The first run is full. Later runs are deltas against the previous run's full extract.
- Deltas add a column named `change_type`: `added`, `updated` or `removed`.
- Rows are matched on `id` if the query selects it, otherwise on all columns.
- Unchanged tables still arrive, with a header only.
- A new extract definition version triggers a full extract.
- `scheduled-activity` covers six months either side of the run date. Rows ageing out are not sent as `removed`, so keep your own history.

## Common conventions

- Dates are `YYYY-MM-DD`, date-times `YYYY-MM-DD HH:MM:SS`, times `HH:MM:SS`.
- **Practitioner identifier types:** `medicus-staff-id`, `medicus-referral-provider-practitioner-id`, `gb-nhs-gp-connect-practitioner-id`, `gb-gmc-number`, `gb-gphc-number`, `gb-hcpc-number`, `gb-nmc-pin`, `sds-user-id`.
- **Organisation identifier types:** `medicus-tenant-id`, `nhs-england-ods-code`, `third-party-system-organisation-id`, `unknown-identifier-type`.

## Identifiable data: columns to tag

Apply tags to these columns wherever the source data is held, including raw and sequenced tables. This is based on the column descriptions; no data has been profiled.

### Patient data

| Table | Column | Category | Status | Note |
|---|---|---|---|---|
| `patient` | `nhs_number` | NHS number | Tag |  |
| `patient` | `official_given_name` | Name | Tag |  |
| `patient` | `official_family_name` | Name | Tag |  |
| `patient` | `preferred_given_name` | Name | Tag |  |
| `patient` | `official_name_prefix` | Name | To be confirmed | Titles alone are not sensitive, but any part of a fully identifiable name should be tagged |
| `patient` | `date_of_birth` | Date of birth | Tag |  |
| `patient` | `date_of_death` | Date of death | Tag |  |
| `patient` | `home_address_line_1` | Address | Tag |  |
| `patient` | `home_address_line_2` | Address | Tag |  |
| `patient` | `home_address_line_3` | Address | Tag |  |
| `patient` | `home_address_locality` | Address | Tag |  |
| `patient` | `home_address_administrative_area` | Address | Tag | Part of the address. Some areas may be small enough (smaller than an LSOA) to locate an individual |
| `patient` | `home_address_postal_code` | Postcode | Tag |  |
| `patient` | `communication_email_address` | Contact detail | Tag |  |
| `patient` | `communication_home_phone_number` | Contact detail | Tag |  |
| `patient` | `communication_mobile_phone_number` | Contact detail | Tag |  |
| `patient` | `guernsey_social_insurance_number` | National identifier | Tag |  |
| `prescription` | `dosage_instruction` | Free text | To be confirmed | Leaning towards tagging, as free text |
| `encounter` | `location_name` | Location | To be confirmed | Could describe a patient's home or a residential home |

Considered and not tagged: `patient.home_address_country`, `patient.id`, and `outbound-referral.unique_booking_reference_number` (only usable with access to e-RS, which as far as we know is not publicly accessible).

### Staff data: excluded

Staff are not pseudonymised or anonymised in the system, so these columns are left untagged.

| Table | Column | Content |
|---|---|---|
| `patient` | `named_gp_name` | Staff name, not patient data |
| `patient` | `named_gp_identifier_value` | Staff identifier, usually GMC |
| `staff` | `name` | Staff name |
| `staff-professional-identifier` | `value` | Professional registration number |
| `coded-entry` | `practitioner_name` | Staff or external clinician name |
| `coded-entry` | `practitioner_identifier_value` | Professional or system identifier |
| `prescription` | `authorised_by_practitioner_name` | Staff name |
| `prescription` | `authorised_by_practitioner_identifier_value` | Professional or system identifier |
| `prescription-issue` | `issued_by_practitioner_name` | Staff name |
| `prescription-issue` | `issued_by_practitioner_identifier_value` | Professional or system identifier |
| `outbound-referral` | `referred_to_practitioner_name` | Clinician name |
| `outbound-referral` | `referred_to_practitioner_identifier_value` | Professional identifier |
| `appointment-practitioner` | `practitioner_name` | Staff name |
| `appointment-practitioner` | `practitioner_identifier_value` | Professional or system identifier |
| `encounter` | `responsible_practitioner_name` | Staff name |
| `encounter` | `responsible_practitioner_identifier_value` | Professional or system identifier |

## patient

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `nhs_number` | string | No spaces |
| `date_of_birth` | date |  |
| `official_name_prefix` | string |  |
| `official_given_name` | string |  |
| `official_family_name` | string |  |
| `preferred_given_name` | string |  |
| `clinical_sex` | string | `male`, `female`, `unknown`; sex at birth, falling back to gender identity |
| `deceased` | boolean |  |
| `is_test_patient` | boolean |  |
| `named_gp_name` | string |  |
| `named_gp_identifier_type` | string | Usually GMC |
| `named_gp_identifier_value` | string |  |
| `home_address_line_1` | string |  |
| `home_address_line_2` | string |  |
| `home_address_line_3` | string |  |
| `home_address_locality` | string |  |
| `home_address_administrative_area` | string |  |
| `home_address_postal_code` | string |  |
| `home_address_country` | string |  |
| `date_of_death` | date |  |
| `registered_gp_ods_code` | string | Practice per PDS, which may not be the sender; can be empty |
| `communication_email_address` | string |  |
| `communication_home_phone_number` | string |  |
| `communication_mobile_phone_number` | string |  |
| `guernsey_social_insurance_number` | string | GY number, no spaces |

## patient-registration

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `patient_id` | UUID | to patient |
| `start_date` | date |  |
| `end_date` | date | Set on deregistration |
| `registration_type` | string | e.g. `permanent`, `temporary`, `immediate-necessary-treatment`; practices can customise |
| `prescriptions_dispensed_by_practice` | boolean |  |
| `care_home_resident` | boolean | May also appear as a code |

## coded-entry

| Column | Type | Notes |
|---|---|---|
| `id` | string | `{care_record_id}-{name}`; one record can give several rows (e.g. code plus product or substance) |
| `care_record_id` | UUID | Shared across a record's rows |
| `patient_id` | UUID | to patient |
| `entity_type` | string | `allergy-intolerance`, `communication`, `consultation-topic`, `document`, `fit-note`, `immunisation`, `investigation-group`, `investigation-result`, `medication-statement`, `note`, `observation`, `outbound-referral`, `prescription` (one issue; `care_record_id` is the issue ID), `problem`, `procedure`. Don't assume codes fall neatly by type |
| `code` | string | SNOMED CT |
| `code_description` | string |  |
| `clinically_relevant_date` | date |  |
| `clinically_relevant_time` | time |  |
| `care_record_sorting_date_time` | datetime | Ordering timestamp |
| `created_in_original_system_date_time` | datetime | For migrated records |
| `created_date_time` | datetime | Page describes it as creation in the original system |
| `encounter_id` | UUID | to encounter; helps de-duplicate activity counts |
| `value_1` | number |  |
| `value_1_unit_code` | string | SNOMED CT |
| `value_1_unit_description` | string |  |
| `value_2` | number | Blood pressure only |
| `value_2_unit_code` | string | SNOMED CT |
| `value_2_unit_description` | string |  |
| `body_site_code` | string | SNOMED CT |
| `body_site_description` | string |  |
| `route_code` | string | SNOMED CT |
| `route_description` | string |  |
| `batch_number` | string | Mainly immunisations |
| `expiry_date` | date | Mainly immunisations |
| `status` | string | `Active`, `Ended`; only some record types |
| `end_date` | date | Only some record types |
| `practitioner_name` | string |  |
| `practitioner_identifier_type` | string |  |
| `practitioner_identifier_value` | string |  |
| `organisation_identifier_type` | string |  |
| `organisation_identifier_value` | string |  |
| `performed_at_local_organisation` | string | `T` here, `F` elsewhere, `N` none recorded (always `N` for allergies, communications, documents, investigations, problems); used by some payment extracts |
| `organisation_name` | string |  |
| `encounter_type_code` | string | SNOMED CT; commonly `1269515004` face to face, `439708006` home, `386472008` phone, `149971000000103` online, `37351000000107` admin |
| `encounter_type_description` | string |  |
| `value_1_comparator` | string | `<`, `<=`, `>`, `>=`, `=`; results and observations only |
| `reference_range_lower_limit` | number | Results and observations; empty if multiple ranges |
| `reference_range_upper_limit` | number | As above |
| `episode` | string | `first`, `subsequent`; problems only |
| `significance` | string | `major`, `minor`, `unknown`; problems only |
| `parent_problem_id` | UUID | Parent's `care_record_id` |
| `clinical_case_id` | UUID | to clinical-case |
| `confidential_from_third_parties` | boolean | Set directly or inherited from a heading or document |

## prescription

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `patient_id` | UUID | to patient |
| `type` | string | `acute`, `repeat`, `variable-repeat`, `repeat-dispensing` |
| `status` | string | `authorised`, `reauthorised`, `discontinued`, `requires-review` |
| `product_code` | string | SNOMED CT / dm+d |
| `product_description` | string |  |
| `dosage_instruction` | string | Free text |
| `start_date` | date | Authorised start |
| `expected_end_date` | date | Derived estimate |
| `authorised_date` | date |  |
| `authorised_by_practitioner_name` | string |  |
| `authorised_by_practitioner_identifier_type` | string |  |
| `authorised_by_practitioner_identifier_value` | string |  |
| `last_issue_date` | date |  |
| `discontinued_date` | date |  |
| `review_date` | date |  |
| `created_date_time` | datetime | In Medicus |
| `created_in_original_system_date_time` | datetime | For migrated records |
| `encounter_id` | UUID | to encounter |
| `clinical_case_id` | UUID | to clinical-case |
| `confidential_from_third_parties` | boolean | Set directly or inherited |

## prescription-issue

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `patient_id` | UUID | to patient |
| `prescription_id` | UUID | to prescription |
| `product_code` | string | SNOMED CT / dm+d |
| `product_description` | string |  |
| `expected_days_supply` | integer |  |
| `supply_end_date` | date | Expected |
| `quantity_value` | number |  |
| `quantity_unit_code` | string | SNOMED CT |
| `quantity_unit_description` | string |  |
| `issue_date` | date |  |
| `issue_method` | string | `electronic-prescription-service`, `fp10ss-printed-script`, `handwritten-script`, `private-handwritten-script`, `private-printed-script`, `fp10-personally-administered`, `fp10-private-controlled-drug`, `gg-ps2016-printed-script`, `gg-private-printed-script`, `local-dispensary`, `fp10mda-ss-printed-script`, `fp10mda-handwritten-script`, `unknown` |
| `issued_by_practitioner_identifier_type` | string |  |
| `issued_by_practitioner_identifier_value` | string |  |
| `issued_by_practitioner_name` | string |  |
| `issued_by_organisation` | string |  |
| `issue_number` | integer | Position in the authorised sequence |
| `issue_status` | string | `not-issued`, `issued` |
| `pharmacy_ods_code` | string | EPS destination pharmacy |
| `created_date_time` | datetime | In Medicus |
| `confidential_from_third_parties` | boolean | From the prescription |

## outbound-referral

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Equals `coded-entry.care_record_id` |
| `patient_id` | UUID | to patient |
| `type` | string | `manual`, `nhs-e-referral`, `bars` |
| `status` | string | `active`, `cancelled`, `sent` |
| `priority` | string | `routine`, `urgent`, `two-week-wait` |
| `referral_date` | date |  |
| `clinical_specialty_code` | string | SNOMED CT |
| `clinical_specialty_description` | string |  |
| `referred_to_organisation_name` | string | Manual and BaRS only |
| `referred_to_organisation_identifier_type` | string |  |
| `referred_to_organisation_identifier_value` | string |  |
| `referred_to_service_name` | string | Manual and BaRS only |
| `referred_to_service_identifier_type` | string |  |
| `referred_to_service_identifier_value` | string |  |
| `referred_to_practitioner_name` | string | Manual only |
| `referred_to_practitioner_identifier_type` | string |  |
| `referred_to_practitioner_identifier_value` | string |  |
| `unique_booking_reference_number` | string | 12-digit UBRN, e-RS only |
| `encounter_id` | UUID | to encounter |
| `created_date_time` | datetime | In Medicus |
| `created_in_original_system_date_time` | datetime | For migrated records |
| `confidential_from_third_parties` | boolean | Set directly or inherited |

## appointment

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `patient_id` | UUID | to patient |
| `status` | string | `pending`, `started`, `seen`, `rescheduled`, `cancelled`, `did-not-attend`, `walked-out` |
| `appointment_type_id` | UUID | to appointment-type |
| `nhs_national_slot_type_category` | string | GPAD category |
| `intended_start_date_time` | datetime |  |
| `intended_end_date_time` | datetime |  |
| `intended_duration_seconds` | number |  |
| `appointment_container_id` | UUID | to appointment-container |
| `delivery_mode` | string | `face-to-face`, `home-visit`, `video`, `phone`, `administration` |
| `linked_encounter_id` | UUID | to encounter, set on completion |
| `arrived_date_time` | datetime |  |
| `booked_date_time` | datetime |  |
| `cancelled_date_time` | datetime |  |
| `rescheduled_date_time` | datetime |  |
| `clinical_case_id` | UUID | to clinical-case |

## appointment-practitioner

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `practitioner_name` | string |  |
| `practitioner_identifier_type` | string |  |
| `practitioner_identifier_value` | string |  |
| `appointment_container_id` | UUID | to appointment-container |

## appointment-container

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Session or clinic |
| `site_id` | UUID | to site, optional |
| `room_id` | UUID | to room, optional |

## appointment-service

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | string |  |

## appointment-type

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | string |  |
| `appointment_service_id` | UUID | to appointment-service |

## site

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | string |  |

## room

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | string |  |
| `site_id` | UUID | to site |

## clinical-case

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `patient_id` | UUID | to patient |
| `commissioned_service_id` | UUID | to commissioned-service, optional |
| `clinical_case_type_id` | UUID | to clinical-case-type |
| `case_status` | string | `open`, `closed` |
| `created_date_time` | datetime |  |
| `closed_date_time` | datetime |  |

## clinical-case-type

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `case_type_name` | string |  |

## encounter

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `patient_id` | UUID | to patient |
| `start_date` | date |  |
| `start_time` | time | If recorded |
| `end_date_time` | datetime | If recorded |
| `actual_duration_seconds` | number | Needs both start time and end |
| `encounter_type_code` | string | Medicus-recorded: `1269515004` face to face, `386472008` phone, `719410009` video, `149971000000103` online, `439708006` home, `37351000000107` admin; GP2GP or migrated data may differ |
| `encounter_type_description` | string |  |
| `responsible_practitioner_name` | string |  |
| `responsible_practitioner_identifier_type` | string | `medicus-staff-id` for own staff |
| `responsible_practitioner_identifier_value` | string |  |
| `location_name` | string |  |
| `location_identifier_type` | string | `medicus-site-id` for own sites |
| `location_identifier_value` | string | to site when type is `medicus-site-id` |
| `confidential_from_third_parties` | boolean | Whole consultation only; false if just some topics are |

## staff

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Matches `medicus-staff-id` identifier values |
| `name` | string | Prefix, first name, surname |
| `gender` | string | `male`, `female`, `indeterminate` |
| `status` | string | `active`, `archived` |

## staff-professional-identifier

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | ID of the source registration |
| `staff_id` | UUID | to staff |
| `type` | string | `gb-gmc-number`, `gb-nmc-pin`, `gb-gphc-number`, `gb-hcpc-number`, `gb-nhs-doctor-index-number`, `gb-nhs-spurious-gp-prescriber-code`; repeats allowed |
| `value` | string |  |

## job-role

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | string |  |
| `status` | string | `active`, `archived` |
| `locum_staff` | boolean |  |
| `gpad_healthcare_professional_type` | string |  |
| `gp_connect_role` | string | NHS RBAC code |

## job-role-assignment

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `staff_id` | UUID | to staff |
| `job_role_id` | UUID | to job-role |

## team

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | string |  |
| `status` | string | `active`, `archived` |

## team-membership

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `team_id` | UUID | to team |
| `staff_id` | UUID | to staff |

## commissioned-service

| Column | Type | Notes |
|---|---|---|
| `id` | UUID | Primary key |
| `name` | string |  |
| `service_identifier` | string |  |
| `commissioning_organisation_identifier` | string |  |
| `commissioning_organisation_identifier_type` | string |  |
| `commissioning_organisation_name` | string |  |

## scheduled-activity

| Column | Type | Notes |
|---|---|---|
| `id` | string | Slots: session ID plus start `YYYYMMDDHHMMSS`; others: UUID |
| `appointment_container_id` | UUID | Empty for meetings and absences |
| `type` | string | `appointment-slot`, `break`, `rota-activity`, `meeting`, `absence` |
| `appointment_type_id` | UUID | Slots only |
| `staff_id` | UUID | Assigned break or rota activity, or absent person; empty for slots and meetings |
| `nhs_national_slot_type_category` | string | Slot: type's default; rota activity or meeting: its own; empty for breaks and absences |
| `room_id` | UUID | From session or meeting; empty for absences |
| `site_id` | UUID | From session or meeting; empty for absences |
| `start_date_time` | datetime | `00:00:00` for absences without a time |
| `end_date_time` | datetime | Absences without an end time run to midnight; slots can be shorter than usual for the type |
| `duration_seconds` | number |  |