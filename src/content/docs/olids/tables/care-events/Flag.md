---
title: Flag
description: A warning or notification shown to people involved in the care of a patient.
sidebar:
  order: 10
---

## Overview

> [!IMPORTANT]
> The Flag table will **not** be provided during testing of Primary Care EMIS data.
> <br>There is no mapping currently undertaken from Primary Care EMIS data to the Flag entity
> <br>The Flag object is expected to be populated as part of Primary Care TPP mapping.

Linked FHIR resource: [🔥 Flag](https://build.fhir.org/flag.html)

A flag is a warning or notification of some sort presented to the user - who may be a clinician or some other person involved in patient care. It usually represents something of sufficient significance to warrant a special display of some sort - rather than just a note in the resource. A flag has a subject representing the resource that will trigger its display. This subject can be of different types, as described in the examples below:

- A note that a patient has an overdue account, which the provider may wish to discuss with them - in case of hardship for example (subject = Patient)
- An outbreak of Ebola in a particular region (subject=Location) so that all patients from that region have a higher risk of having that condition
- A particular provider is unavailable for referrals over a given period (subject = Practitioner)
- A patient who is enrolled in a clinical trial (subject=Group)
- Special guidance or caveats to be aware of when following a protocol (subject=PlanDefinition)
- Warnings about using a drug in a formulary requires special approval (subject=Medication)

A flag is typically presented as a label in a prominent location in the record to notify the clinician of the potential issues, though it may also appear in other contexts; e.g. notes applicable to a radiology technician, or to a clinician performing a home visit. For patients, the information in the flag will often be derived from the record, and therefore, for a thorough and careful clinician, who has the time to review the notes will be redundant. However, given the volume of information frequently found in patients' records and the potentially serious consequences of losing sight of some facts, this redundancy is deemed appropriate. As well, some flags may reflect information not captured by any other resource in the record. (E.g. "Patient has large dog at home")

Examples of Patient related issues that might appear in flags:

- Risks to the patient (functional risk of falls, spousal restraining order, latex allergy)
- Patient's needs for special accommodations (hard of hearing, need for easy-open caps)
- Risks to providers (dog in house, patient may bite, infection control precautions)
- Administrative concerns (incomplete information, prepayment required due to credit risk)

## Columns

| Column Name | Data Type (Size) | Description | PK/FK | Compass Equivalent |
| --- | --- | --- | --- | --- |
| `ID` | `UUID` | Unique business identifier for the entity. | PK | `id` |
| `LDS_SOURCE_RECORD_ID` | `UUID` | lds record id. | | -- |
| `PATIENT_ID` | `UUID` | patient id. | FK -> [Patient](../people/Patient.md).ID | `patient_id` |
| `PERSON_ID` | `UUID` | person id. | FK -> [Person](../people/Person.md).ID | `person_id` |
| `PUBLISHER_ORGANISATION_ID` | `UUID` | linked organisaiton id publisher. see [schema notes: publisher, provider, author](../how-to-read-the-tables.md#provider-author-publisher-organisation-id). | FK -> [Organisation](../organisations-and-staff/Organisation.md).ID | `organization_id` |
| `PROVIDER_ORGANISATION_ID` | `UUID` | linked organisaiton id provider. see [schema notes: publisher, provider, author](../how-to-read-the-tables.md#provider-author-publisher-organisation-id) | FK -> [ORANGANISATION](../organisations-and-staff/Organisation.md).ID | -- |
| `AUTHOR_ORGANISATION_ID` | `UUID` | linked organisation id. see [schema notes: publisher, provider, author](../how-to-read-the-tables.md#provider-author-publisher-organisation-id) | FK -> [ORANGANISATION](../organisations-and-staff/Organisation.md).ID | -- |
| `EFFECTIVE_DATE` | `DATE` | The date at which the flag was considered effective from | | -- |
| `EXPIRED_DATE` | `DATE` | The date at which the flag will no longer apply | | -- |
| `IS_ACTIVE` | `BOOLEAN` | True/False is the flag active | | -- |
| `FLAG_TEXT` | `VARCHAR` | The note relating to the flag | | -- |
| `LDS_IS_DELETED` | `BOOLEAN` | lds is deleted. | | -- |
| `PUBLISHER_ORGANISATION_CODE` | `VARCHAR` | The Organisation Data Service (ODS) code of the organisation who, acting as the data controller, publishes the data. | | `organization_id` |
| `SOURCE_EXTRACTION_DATE` | `TIMESTAMP` | source extraction date. | | -- |
| `LDS_SOURCE_DATASET` | `VARCHAR` | The name of the source dataset (or system) that the record is obtained from | - | -- |
| `LDS_TRANSFORM_DATETIME` | `TIMESTAMP_LTZ` | lds transform date time. | | -- |
