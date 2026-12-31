---
title: Database diagram
description: Diagrams and tables of how the OLIDS tables join to each other.
sidebar:
  order: 3
---

This page shows how the OLIDS tables join. It is split into subjects, because one diagram of every table is too large to read.

> [!NOTE]
> The diagrams and tables come from the `PK/FK` columns on each table's page. Whether some relationships are optional or mandatory is still being clarified.

In each diagram, a line's label is the column that makes the join.

## People and patients

```mermaid
erDiagram
    PERSON ||--o{ PATIENT : PERSON_ID
    PATIENT ||--|| PATIENT_PERSON : PATIENT_ID
    PERSON ||--o{ PATIENT_PERSON : PERSON_ID
    PATIENT ||--o{ PATIENT_ADDRESS : PATIENT_ID
    PERSON ||--o{ PATIENT_ADDRESS : PERSON_ID
    PATIENT_ADDRESS ||--|| PATIENT_UPRN : PATIENT_ADDRESS_ID
    PATIENT ||--o{ PATIENT_CONTACT : PATIENT_ID
    PERSON ||--o{ PATIENT_CONTACT : PERSON_ID
    PATIENT ||--|| PATIENT_AGE_FLAGS : ID
    PATIENT ||--o{ NATIONAL_DATA_OPT_OUT : alternate_patient_keys
```

[National_Data_Opt_Out](people/National_Data_Opt_Out.md) joins to Patient by `SK_PATIENT_ID` or `NHS_NUMBER`, not by the usual `ID`.

## Episodes, encounters and appointments

```mermaid
erDiagram
    PRACTITIONER_IN_ROLE ||--o{ EPISODE_OF_CARE : USUAL_GP_PRACTITIONER_IN_ROLE_ID
    EPISODE_OF_CARE ||--o{ ENCOUNTER : EPISODE_OF_CARE_ID
    APPOINTMENT ||--o{ ENCOUNTER : APPOINTMENT_ID
```

## Orders, observations and medication

```mermaid
erDiagram
    OBSERVATION ||--o{ OBSERVATION : PARENT_OBSERVATION_ID
    OBSERVATION ||--o{ DIAGNOSTIC_ORDER : PARENT_OBSERVATION_ID
    OBSERVATION ||--o{ MEDICATION_STATEMENT : OBSERVATION_ID
    ALLERGY_INTOLERANCE ||--o{ MEDICATION_STATEMENT : ALLERGY_INTOLERANCE_ID
    DIAGNOSTIC_ORDER ||--o{ MEDICATION_STATEMENT : DIAGNOSTIC_ORDER_ID
    REFERRAL_REQUEST ||--o{ MEDICATION_STATEMENT : REFERRAL_REQUEST_ID
    MEDICATION_STATEMENT ||--o{ MEDICATION_ORDER : MEDICATION_STATEMENT_ID
    OBSERVATION ||--o{ MEDICATION_ORDER : OBSERVATION_ID
    ALLERGY_INTOLERANCE ||--o{ MEDICATION_ORDER : ALLERGY_INTOLERANCE_ID
    DIAGNOSTIC_ORDER ||--o{ MEDICATION_ORDER : DIAGNOSTIC_ORDER_ID
    REFERRAL_REQUEST ||--o{ MEDICATION_ORDER : REFERRAL_REQUEST_ID
```

## What care events have in common

Most care event tables also join to the patient, person, encounter and practitioner. This table gives the column to use for each.

| Table | [Patient](people/Patient.md) | [Person](people/Person.md) | [Encounter](care-events/Encounter.md) | [Practitioner](organisations-and-staff/Practitioner.md) |
| --- | --- | --- | --- | --- |
| [Episode_Of_Care](care-events/Episode_Of_Care.md) | `PATIENT_ID` | `PERSON_ID` | No | No |
| [Encounter](care-events/Encounter.md) | `PATIENT_ID` | `PERSON_ID` | No | `PRACTITIONER_ID` |
| [Observation](care-events/Observation.md) | `PATIENT_ID` | `PERSON_ID` | `ENCOUNTER_ID` | `PRACTITIONER_ID` |
| [Allergy_Intolerance](care-events/Allergy_Intolerance.md) | `PATIENT_ID` | `PERSON_ID` | `ENCOUNTER_ID` | `PRACTITIONER_ID` |
| [Diagnostic_Order](care-events/Diagnostic_Order.md) | `PATIENT_ID` | `PERSON_ID` | `ENCOUNTER_ID` | `PRACTITIONER_ID` |
| [Procedure_Request](care-events/Procedure_Request.md) | `PATIENT_ID` | `PERSON_ID` | `ENCOUNTER_ID` | `PRACTITIONER_ID` |
| [Referral_Request](care-events/Referral_Request.md) | `PATIENT_ID` | `PERSON_ID` | `ENCOUNTER_ID` | `PRACTITIONER_ID` |
| [Medication_Statement](care-events/Medication_Statement.md) | `PATIENT_ID` | `PERSON_ID` | `ENCOUNTER_ID` | `PRACTITIONER_ID` |
| [Medication_Order](care-events/Medication_Order.md) | `PATIENT_ID` | `PERSON_ID` | `ENCOUNTER_ID` | `PRACTITIONER_ID` |
| [Flag](care-events/Flag.md) | `PATIENT_ID` | `PERSON_ID` | No | No |

## Appointments, schedules and staff

```mermaid
erDiagram
    PRACTITIONER ||--o{ PRACTITIONER_IN_ROLE : PRACTITIONER_ID
    LOCATION ||--o{ SCHEDULE : LOCATION_ID
    PRACTITIONER ||--o{ SCHEDULE : PRACTITIONER_ID
    SCHEDULE ||--o{ SCHEDULE_PRACTITIONER : SCHEDULE_ID
    PRACTITIONER ||--o{ SCHEDULE_PRACTITIONER : PRACTITIONER_ID
    PRACTITIONER_IN_ROLE ||--o{ APPOINTMENT : PRACTITIONER_IN_ROLE_ID
    SCHEDULE ||--o{ APPOINTMENT : SCHEDULE_ID
    APPOINTMENT ||--o{ APPOINTMENT_PRACTITIONER : APPOINTMENT_ID
    PRACTITIONER ||--o{ APPOINTMENT_PRACTITIONER : PRACTITIONER_ID
    LOCATION ||--o{ LOCATION_CONTACT : LOCATION_ID
```

Appointment and Appointment_Practitioner also join to [Patient](people/Patient.md) by `PATIENT_ID` and [Person](people/Person.md) by `PERSON_ID`.

## Codes

These columns hold the ID of a code in [Concept](codes/Concept.md).

| Table | Columns that join to Concept |
| --- | --- |
| [Allergy_Intolerance](care-events/Allergy_Intolerance.md) | `CLINICAL_EFFECTIVE_DATE_PRECISION_SOURCE_CONCEPT_ID`<br>`ALLERGY_INTOLERANCE_SOURCE_CONCEPT_ID` |
| [Appointment](appointments/Appointment.md) | `APPOINTMENT_STATUS_SOURCE_CONCEPT_ID`<br>`BOOKING_METHOD_SOURCE_CONCEPT_ID`<br>`CONTACT_MODE_SOURCE_CONCEPT_ID` |
| [Concept_Map](codes/Concept_Map.md) | `SOURCE_CONCEPT_ID`<br>`TARGET_CONCEPT_ID` |
| [Diagnostic_Order](care-events/Diagnostic_Order.md) | `CLINICAL_EFFECTIVE_DATE_PRECISION_SOURCE_CONCEPT_ID`<br>`RESULT_MEASUREMENT_UNITS_SOURCE_CONCEPT_ID`<br>`DIAGNOSTIC_ORDER_SOURCE_CONCEPT_ID`<br>`EPISODICITY_SOURCE_CONCEPT_ID` |
| [Encounter](care-events/Encounter.md) | `ENCOUNTER_SOURCE_CONCEPT_ID`<br>`CLINICAL_EFFECTIVE_DATE_PRECISION_SOURCE_CONCEPT_ID` |
| [Episode_Of_Care](care-events/Episode_Of_Care.md) | `EPISODE_TYPE_SOURCE_CONCEPT_ID`<br>`EPISODE_STATUS_SOURCE_CONCEPT_ID` |
| [Location](organisations-and-staff/Location.md) | `LOCATION_TYPE_SOURCE_CONCEPT_ID` |
| [Location_Contact](organisations-and-staff/Location_Contact.md) | `CONTACT_TYPE_SOURCE_CONCEPT_ID` |
| [Medication_Order](care-events/Medication_Order.md) | `CLINICAL_EFFECTIVE_DATE_PRECISION_SOURCE_CONCEPT_ID`<br>`MEDICATION_ORDER_SOURCE_CONCEPT_ID` |
| [Medication_Statement](care-events/Medication_Statement.md) | `CLINICAL_EFFECTIVE_DATE_PRECISION_SOURCE_CONCEPT_ID`<br>`AUTHORISATION_TYPE_SOURCE_CONCEPT_ID`<br>`MEDICATION_STATEMENT_SOURCE_CONCEPT_ID` |
| [Observation](care-events/Observation.md) | `CLINICAL_EFFECTIVE_DATE_PRECISION_SOURCE_CONCEPT_ID`<br>`RESULT_VALUE_UNITS_SOURCE_CONCEPT_ID`<br>`OBSERVATION_SOURCE_CONCEPT_ID`<br>`EPISODICITY_SOURCE_CONCEPT_ID` |
| [Organisation](organisations-and-staff/Organisation.md) | `PRIMARY_LOCATION_TYPE_SOURCE_CONCEPT_ID` |
| [Patient](people/Patient.md) | `GENDER_SOURCE_CONCEPT_ID`<br>`ETHNICITY_SOURCE_CONCEPT_ID` |
| [Patient_Address](people/Patient_Address.md) | `ADDRESS_TYPE_SOURCE_CONCEPT_ID` |
| [Patient_Contact](people/Patient_Contact.md) | `CONTACT_TYPE_SOURCE_CONCEPT_ID` |
| [Procedure_Request](care-events/Procedure_Request.md) | `CLINICAL_EFFECTIVE_DATE_PRECISION_SOURCE_CONCEPT_ID`<br>`PROCEDURE_REQUEST_SOURCE_CONCEPT_ID` |
| [Referral_Request](care-events/Referral_Request.md) | `CLINICAL_EFFECTIVE_DATE_PRECISION_SOURCE_CONCEPT_ID`<br>`REFERRAL_REQUEST_PRIORITY_SOURCE_CONCEPT_ID`<br>`REFERRAL_REQUEST_TYPE_SOURCE_CONCEPT_ID`<br>`REFERRAL_REQUEST_SPECIALTY_SOURCE_CONCEPT_ID`<br>`REFERRAL_REQUEST_SOURCE_CONCEPT_ID` |

## Organisations

These columns hold the ID of an [Organisation](organisations-and-staff/Organisation.md). For what publisher, provider and author mean, see [How to read the tables](how-to-read-the-tables.md#provider-author-publisher-organisation-id).

| Table | Columns that join to Organisation |
| --- | --- |
| [Allergy_Intolerance](care-events/Allergy_Intolerance.md) | `PUBLISHER_ORGANISATION_ID`<br>`PROVIDER_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID` |
| [Appointment](appointments/Appointment.md) | `PUBLISHER_ORGANISATION_ID`<br>`PROVIDER_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID` |
| [Appointment_Practitioner](appointments/Appointment_Practitioner.md) | `PUBLISHER_ORGANISATION_ID`<br>`PROVIDER_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID` |
| [Diagnostic_Order](care-events/Diagnostic_Order.md) | `PUBLISHER_ORGANISATION_ID`<br>`PROVIDER_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID` |
| [Encounter](care-events/Encounter.md) | `PUBLISHER_ORGANISATION_ID`<br>`PROVIDER_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID` |
| [Episode_Of_Care](care-events/Episode_Of_Care.md) | `PUBLISHER_ORGANISATION_ID`<br>`MANAGING_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID` |
| [Flag](care-events/Flag.md) | `PUBLISHER_ORGANISATION_ID`<br>`PROVIDER_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID` |
| [Location](organisations-and-staff/Location.md) | `MANAGING_ORGANISATION_ID` |
| [Medication_Order](care-events/Medication_Order.md) | `PUBLISHER_ORGANISATION_ID`<br>`PROVIDER_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID` |
| [Medication_Statement](care-events/Medication_Statement.md) | `PUBLISHER_ORGANISATION_ID`<br>`PROVIDER_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID` |
| [Observation](care-events/Observation.md) | `PUBLISHER_ORGANISATION_ID`<br>`PROVIDER_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID` |
| [Organisation](organisations-and-staff/Organisation.md) | `PARENT_ORGANISATION_ID` |
| [Patient](people/Patient.md) | `PUBLISHER_ORGANISATION_ID`<br>`PROVIDER_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID`<br>`REGISTERED_PRACTICE_ORGANISATION_ID` |
| [Patient_Address](people/Patient_Address.md) | `PUBLISHER_ORGANISATION_ID`<br>`PROVIDER_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID` |
| [Practitioner](organisations-and-staff/Practitioner.md) | `PUBLISHER_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID` |
| [Practitioner_In_Role](organisations-and-staff/Practitioner_In_Role.md) | `PUBLISHER_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID`<br>`EMPLOYER_ORGANISATION_ID` |
| [Procedure_Request](care-events/Procedure_Request.md) | `PUBLISHER_ORGANISATION_ID`<br>`PROVIDER_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID` |
| [Referral_Request](care-events/Referral_Request.md) | `PUBLISHER_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID` |
| [Schedule](appointments/Schedule.md) | `PUBLISHER_ORGANISATION_ID`<br>`PROVIDER_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID` |
| [Schedule_Practitioner](appointments/Schedule_Practitioner.md) | `PUBLISHER_ORGANISATION_ID`<br>`PROVIDER_ORGANISATION_ID`<br>`AUTHOR_ORGANISATION_ID` |
