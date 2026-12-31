---
title: How the Medicus tables join
description: Diagrams of how the Medicus tables join, and the joins to be careful with. This is a draft.
sidebar:
  label: How the tables join
  order: 3
---

Source: https://build.medicus.health/bulk-data-extracts/schema/ (read 30 December 2026).

Table names are the CSV file names with hyphens written as underscores. Only key and a few identifying columns are shown.

**How to read the lines**

- Solid: a foreign key or ID match stated in the schema.
- Dashed: a conditional match, which depends on an identifier type or entity_type.
- Cardinality (mandatory or optional) is inferred from the descriptions. The schema does not declare constraints.

**Join traps**

- `coded_entry.id` is one per row. `care_record_id` repeats across rows, so joins on it (referrals, prescription issues, parent problems) can fan out.
- `appointment_practitioner` links to the session, not the appointment, so a session with several practitioners multiplies appointment rows.
- `encounter` joins to `site` only where `location_identifier_type` is `medicus-site-id`.
- Practitioner columns join to `staff` only where the identifier type is `medicus-staff-id`. For GMC, NMC, GPhC or HCPC values, matching on `staff_professional_identifier.type` and `value` should work, but the schema does not describe that join and a person can have several rows of one type, so it is not drawn.
- `outbound_referral` has no `clinical_case_id`; only its coded entry does.

### All tables

```mermaid
erDiagram
    patient ||--o{ patient_registration : "patient_id"
    patient ||--o{ coded_entry : "patient_id"
    patient ||--o{ prescription : "patient_id"
    patient ||--o{ prescription_issue : "patient_id"
    patient ||--o{ outbound_referral : "patient_id"
    patient ||--o{ appointment : "patient_id"
    patient ||--o{ clinical_case : "patient_id"
    patient ||--o{ encounter : "patient_id"
    encounter |o--o{ coded_entry : "encounter_id"
    encounter |o--o{ prescription : "encounter_id"
    encounter |o--o{ outbound_referral : "encounter_id"
    encounter |o--o{ appointment : "linked_encounter_id"
    clinical_case |o--o{ coded_entry : "clinical_case_id"
    clinical_case |o--o{ prescription : "clinical_case_id"
    clinical_case |o--o{ appointment : "clinical_case_id"
    coded_entry |o--o{ coded_entry : "parent_problem_id to care_record_id"
    prescription ||--o{ prescription_issue : "prescription_id"
    outbound_referral ||--|{ coded_entry : "id = care_record_id"
    prescription_issue |o..o{ coded_entry : "id = care_record_id, prescription rows"
    clinical_case_type ||--o{ clinical_case : "clinical_case_type_id"
    commissioned_service |o--o{ clinical_case : "commissioned_service_id"
    appointment_type ||--o{ appointment : "appointment_type_id"
    appointment_container ||--o{ appointment : "appointment_container_id"
    appointment_container ||--o{ appointment_practitioner : "appointment_container_id"
    appointment_service ||--o{ appointment_type : "appointment_service_id"
    site |o--o{ appointment_container : "site_id"
    room |o--o{ appointment_container : "room_id"
    site ||--o{ room : "site_id"
    site |o..o{ encounter : "location_identifier_value"
    appointment_container |o--o{ scheduled_activity : "appointment_container_id"
    appointment_type |o--o{ scheduled_activity : "appointment_type_id"
    staff |o--o{ scheduled_activity : "staff_id"
    room |o--o{ scheduled_activity : "room_id"
    site |o--o{ scheduled_activity : "site_id"
    staff ||--o{ staff_professional_identifier : "staff_id"
    staff ||--o{ job_role_assignment : "staff_id"
    job_role ||--o{ job_role_assignment : "job_role_id"
    team ||--o{ team_membership : "team_id"
    staff ||--o{ team_membership : "staff_id"
    staff |o..o{ patient : "named GP"
    staff |o..o{ coded_entry : "practitioner"
    staff |o..o{ prescription : "authorised by"
    staff |o..o{ prescription_issue : "issued by"
    staff |o..o{ outbound_referral : "referred to"
    staff |o..o{ encounter : "responsible"
    staff |o..o{ appointment_practitioner : "session practitioner"
    patient {
        uuid id PK
        string nhs_number
        string named_gp_identifier_value FK "staff.id if medicus-staff-id"
    }
    patient_registration {
        uuid id PK
        uuid patient_id FK
        date start_date
        date end_date
        string registration_type
    }
    coded_entry {
        string id PK "care_record_id-name"
        uuid care_record_id "shared by rows"
        uuid patient_id FK
        string entity_type
        string code "SNOMED CT"
        uuid encounter_id FK
        uuid clinical_case_id FK
        uuid parent_problem_id FK "parent care_record_id"
        string practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    prescription {
        uuid id PK
        uuid patient_id FK
        string product_code "dm+d"
        uuid encounter_id FK
        uuid clinical_case_id FK
        string authorised_by_practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    prescription_issue {
        uuid id PK
        uuid patient_id FK
        uuid prescription_id FK
        date issue_date
        string issued_by_practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    outbound_referral {
        uuid id PK "= coded_entry.care_record_id"
        uuid patient_id FK
        uuid encounter_id FK
        string status
        string referred_to_practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    encounter {
        uuid id PK
        uuid patient_id FK
        date start_date
        string responsible_practitioner_identifier_value FK "staff.id if medicus-staff-id"
        string location_identifier_value FK "site.id if medicus-site-id"
    }
    clinical_case {
        uuid id PK
        uuid patient_id FK
        uuid commissioned_service_id FK
        uuid clinical_case_type_id FK
        string case_status
    }
    clinical_case_type {
        uuid id PK
        string case_type_name
    }
    commissioned_service {
        uuid id PK
        string name
        string service_identifier
    }
    appointment {
        uuid id PK
        uuid patient_id FK
        uuid appointment_type_id FK
        uuid appointment_container_id FK
        uuid linked_encounter_id FK
        uuid clinical_case_id FK
        string status
    }
    appointment_practitioner {
        uuid id PK
        uuid appointment_container_id FK
        string practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    appointment_container {
        uuid id PK "session or clinic"
        uuid site_id FK
        uuid room_id FK
    }
    appointment_type {
        uuid id PK
        string name
        uuid appointment_service_id FK
    }
    appointment_service {
        uuid id PK
        string name
    }
    site {
        uuid id PK
        string name
    }
    room {
        uuid id PK
        string name
        uuid site_id FK
    }
    scheduled_activity {
        string id PK
        string type
        uuid appointment_container_id FK
        uuid appointment_type_id FK
        uuid staff_id FK
        uuid room_id FK
        uuid site_id FK
        datetime start_date_time
    }
    staff {
        uuid id PK
        string name
        string status
    }
    staff_professional_identifier {
        uuid id PK
        uuid staff_id FK
        string type
        string value
    }
    job_role {
        uuid id PK
        string name
    }
    job_role_assignment {
        uuid id PK
        uuid staff_id FK
        uuid job_role_id FK
    }
    team {
        uuid id PK
        string name
    }
    team_membership {
        uuid id PK
        uuid team_id FK
        uuid staff_id FK
    }
```

### 1. Patient hub

Every table that carries patient_id.

```mermaid
erDiagram
    patient ||--o{ patient_registration : "patient_id"
    patient ||--o{ coded_entry : "patient_id"
    patient ||--o{ prescription : "patient_id"
    patient ||--o{ prescription_issue : "patient_id"
    patient ||--o{ outbound_referral : "patient_id"
    patient ||--o{ appointment : "patient_id"
    patient ||--o{ clinical_case : "patient_id"
    patient ||--o{ encounter : "patient_id"
    patient {
        uuid id PK
        string nhs_number
        string named_gp_identifier_value FK "staff.id if medicus-staff-id"
    }
    patient_registration {
        uuid id PK
        uuid patient_id FK
        date start_date
        date end_date
        string registration_type
    }
    encounter {
        uuid id PK
        uuid patient_id FK
        date start_date
        string responsible_practitioner_identifier_value FK "staff.id if medicus-staff-id"
        string location_identifier_value FK "site.id if medicus-site-id"
    }
    coded_entry {
        string id PK "care_record_id-name"
        uuid care_record_id "shared by rows"
        uuid patient_id FK
        string entity_type
        string code "SNOMED CT"
        uuid encounter_id FK
        uuid clinical_case_id FK
        uuid parent_problem_id FK "parent care_record_id"
        string practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    prescription {
        uuid id PK
        uuid patient_id FK
        string product_code "dm+d"
        uuid encounter_id FK
        uuid clinical_case_id FK
        string authorised_by_practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    prescription_issue {
        uuid id PK
        uuid patient_id FK
        uuid prescription_id FK
        date issue_date
        string issued_by_practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    outbound_referral {
        uuid id PK "= coded_entry.care_record_id"
        uuid patient_id FK
        uuid encounter_id FK
        string status
        string referred_to_practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    appointment {
        uuid id PK
        uuid patient_id FK
        uuid appointment_type_id FK
        uuid appointment_container_id FK
        uuid linked_encounter_id FK
        uuid clinical_case_id FK
        string status
    }
    clinical_case {
        uuid id PK
        uuid patient_id FK
        uuid commissioned_service_id FK
        uuid clinical_case_type_id FK
        string case_status
    }
```

### 2. Clinical record

Encounters, coded entries, problems and referrals.

```mermaid
erDiagram
    patient ||--o{ coded_entry : "patient_id"
    patient ||--o{ outbound_referral : "patient_id"
    patient ||--o{ clinical_case : "patient_id"
    patient ||--o{ encounter : "patient_id"
    encounter |o--o{ coded_entry : "encounter_id"
    encounter |o--o{ outbound_referral : "encounter_id"
    clinical_case |o--o{ coded_entry : "clinical_case_id"
    coded_entry |o--o{ coded_entry : "parent_problem_id to care_record_id"
    outbound_referral ||--|{ coded_entry : "id = care_record_id"
    site |o..o{ encounter : "location_identifier_value"
    patient {
        uuid id PK
        string nhs_number
        string named_gp_identifier_value FK "staff.id if medicus-staff-id"
    }
    encounter {
        uuid id PK
        uuid patient_id FK
        date start_date
        string responsible_practitioner_identifier_value FK "staff.id if medicus-staff-id"
        string location_identifier_value FK "site.id if medicus-site-id"
    }
    coded_entry {
        string id PK "care_record_id-name"
        uuid care_record_id "shared by rows"
        uuid patient_id FK
        string entity_type
        string code "SNOMED CT"
        uuid encounter_id FK
        uuid clinical_case_id FK
        uuid parent_problem_id FK "parent care_record_id"
        string practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    outbound_referral {
        uuid id PK "= coded_entry.care_record_id"
        uuid patient_id FK
        uuid encounter_id FK
        string status
        string referred_to_practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    clinical_case {
        uuid id PK
        uuid patient_id FK
        uuid commissioned_service_id FK
        uuid clinical_case_type_id FK
        string case_status
    }
    site {
        uuid id PK
        string name
    }
```

### 3. Prescribing

Authorisations, issues and their coded entry rows.

```mermaid
erDiagram
    patient ||--o{ coded_entry : "patient_id"
    patient ||--o{ prescription : "patient_id"
    patient ||--o{ prescription_issue : "patient_id"
    patient ||--o{ clinical_case : "patient_id"
    patient ||--o{ encounter : "patient_id"
    encounter |o--o{ coded_entry : "encounter_id"
    encounter |o--o{ prescription : "encounter_id"
    clinical_case |o--o{ coded_entry : "clinical_case_id"
    clinical_case |o--o{ prescription : "clinical_case_id"
    prescription ||--o{ prescription_issue : "prescription_id"
    prescription_issue |o..o{ coded_entry : "id = care_record_id, prescription rows"
    patient {
        uuid id PK
        string nhs_number
        string named_gp_identifier_value FK "staff.id if medicus-staff-id"
    }
    prescription {
        uuid id PK
        uuid patient_id FK
        string product_code "dm+d"
        uuid encounter_id FK
        uuid clinical_case_id FK
        string authorised_by_practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    prescription_issue {
        uuid id PK
        uuid patient_id FK
        uuid prescription_id FK
        date issue_date
        string issued_by_practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    coded_entry {
        string id PK "care_record_id-name"
        uuid care_record_id "shared by rows"
        uuid patient_id FK
        string entity_type
        string code "SNOMED CT"
        uuid encounter_id FK
        uuid clinical_case_id FK
        uuid parent_problem_id FK "parent care_record_id"
        string practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    encounter {
        uuid id PK
        uuid patient_id FK
        date start_date
        string responsible_practitioner_identifier_value FK "staff.id if medicus-staff-id"
        string location_identifier_value FK "site.id if medicus-site-id"
    }
    clinical_case {
        uuid id PK
        uuid patient_id FK
        uuid commissioned_service_id FK
        uuid clinical_case_type_id FK
        string case_status
    }
```

### 4. Clinical cases

The case, its reference data and what links to it.

```mermaid
erDiagram
    patient ||--o{ clinical_case : "patient_id"
    clinical_case |o--o{ coded_entry : "clinical_case_id"
    clinical_case |o--o{ prescription : "clinical_case_id"
    clinical_case |o--o{ appointment : "clinical_case_id"
    clinical_case_type ||--o{ clinical_case : "clinical_case_type_id"
    commissioned_service |o--o{ clinical_case : "commissioned_service_id"
    patient {
        uuid id PK
        string nhs_number
        string named_gp_identifier_value FK "staff.id if medicus-staff-id"
    }
    clinical_case {
        uuid id PK
        uuid patient_id FK
        uuid commissioned_service_id FK
        uuid clinical_case_type_id FK
        string case_status
    }
    clinical_case_type {
        uuid id PK
        string case_type_name
    }
    commissioned_service {
        uuid id PK
        string name
        string service_identifier
    }
    coded_entry {
        string id PK "care_record_id-name"
        uuid care_record_id "shared by rows"
        uuid patient_id FK
        string entity_type
        string code "SNOMED CT"
        uuid encounter_id FK
        uuid clinical_case_id FK
        uuid parent_problem_id FK "parent care_record_id"
        string practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    prescription {
        uuid id PK
        uuid patient_id FK
        string product_code "dm+d"
        uuid encounter_id FK
        uuid clinical_case_id FK
        string authorised_by_practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    appointment {
        uuid id PK
        uuid patient_id FK
        uuid appointment_type_id FK
        uuid appointment_container_id FK
        uuid linked_encounter_id FK
        uuid clinical_case_id FK
        string status
    }
```

### 5. Appointments

Booked appointments, sessions and where they are held.

```mermaid
erDiagram
    patient ||--o{ appointment : "patient_id"
    encounter |o--o{ appointment : "linked_encounter_id"
    appointment_type ||--o{ appointment : "appointment_type_id"
    appointment_container ||--o{ appointment : "appointment_container_id"
    appointment_container ||--o{ appointment_practitioner : "appointment_container_id"
    appointment_service ||--o{ appointment_type : "appointment_service_id"
    site |o--o{ appointment_container : "site_id"
    room |o--o{ appointment_container : "room_id"
    site ||--o{ room : "site_id"
    site |o..o{ encounter : "location_identifier_value"
    patient {
        uuid id PK
        string nhs_number
        string named_gp_identifier_value FK "staff.id if medicus-staff-id"
    }
    appointment {
        uuid id PK
        uuid patient_id FK
        uuid appointment_type_id FK
        uuid appointment_container_id FK
        uuid linked_encounter_id FK
        uuid clinical_case_id FK
        string status
    }
    appointment_type {
        uuid id PK
        string name
        uuid appointment_service_id FK
    }
    appointment_service {
        uuid id PK
        string name
    }
    appointment_container {
        uuid id PK "session or clinic"
        uuid site_id FK
        uuid room_id FK
    }
    appointment_practitioner {
        uuid id PK
        uuid appointment_container_id FK
        string practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    site {
        uuid id PK
        string name
    }
    room {
        uuid id PK
        string name
        uuid site_id FK
    }
    encounter {
        uuid id PK
        uuid patient_id FK
        date start_date
        string responsible_practitioner_identifier_value FK "staff.id if medicus-staff-id"
        string location_identifier_value FK "site.id if medicus-site-id"
    }
```

### 6. Scheduled activity

Slots, breaks, rota activity, meetings and absences.

```mermaid
erDiagram
    appointment_service ||--o{ appointment_type : "appointment_service_id"
    site |o--o{ appointment_container : "site_id"
    room |o--o{ appointment_container : "room_id"
    site ||--o{ room : "site_id"
    appointment_container |o--o{ scheduled_activity : "appointment_container_id"
    appointment_type |o--o{ scheduled_activity : "appointment_type_id"
    staff |o--o{ scheduled_activity : "staff_id"
    room |o--o{ scheduled_activity : "room_id"
    site |o--o{ scheduled_activity : "site_id"
    scheduled_activity {
        string id PK
        string type
        uuid appointment_container_id FK
        uuid appointment_type_id FK
        uuid staff_id FK
        uuid room_id FK
        uuid site_id FK
        datetime start_date_time
    }
    appointment_container {
        uuid id PK "session or clinic"
        uuid site_id FK
        uuid room_id FK
    }
    appointment_type {
        uuid id PK
        string name
        uuid appointment_service_id FK
    }
    appointment_service {
        uuid id PK
        string name
    }
    staff {
        uuid id PK
        string name
        string status
    }
    site {
        uuid id PK
        string name
    }
    room {
        uuid id PK
        string name
        uuid site_id FK
    }
```

### 7. Workforce

Staff, registrations, job roles and teams.

```mermaid
erDiagram
    staff ||--o{ staff_professional_identifier : "staff_id"
    staff ||--o{ job_role_assignment : "staff_id"
    job_role ||--o{ job_role_assignment : "job_role_id"
    team ||--o{ team_membership : "team_id"
    staff ||--o{ team_membership : "staff_id"
    staff {
        uuid id PK
        string name
        string status
    }
    staff_professional_identifier {
        uuid id PK
        uuid staff_id FK
        string type
        string value
    }
    job_role_assignment {
        uuid id PK
        uuid staff_id FK
        uuid job_role_id FK
    }
    job_role {
        uuid id PK
        string name
    }
    team_membership {
        uuid id PK
        uuid team_id FK
        uuid staff_id FK
    }
    team {
        uuid id PK
        string name
    }
```

### 8. Staff attribution

Practitioner columns that resolve to staff.id when the identifier type is medicus-staff-id, plus the direct staff_id on scheduled activity.

```mermaid
erDiagram
    staff |o--o{ scheduled_activity : "staff_id"
    staff |o..o{ patient : "named GP"
    staff |o..o{ coded_entry : "practitioner"
    staff |o..o{ prescription : "authorised by"
    staff |o..o{ prescription_issue : "issued by"
    staff |o..o{ outbound_referral : "referred to"
    staff |o..o{ encounter : "responsible"
    staff |o..o{ appointment_practitioner : "session practitioner"
    staff {
        uuid id PK
        string name
        string status
    }
    patient {
        uuid id PK
        string nhs_number
        string named_gp_identifier_value FK "staff.id if medicus-staff-id"
    }
    encounter {
        uuid id PK
        uuid patient_id FK
        date start_date
        string responsible_practitioner_identifier_value FK "staff.id if medicus-staff-id"
        string location_identifier_value FK "site.id if medicus-site-id"
    }
    coded_entry {
        string id PK "care_record_id-name"
        uuid care_record_id "shared by rows"
        uuid patient_id FK
        string entity_type
        string code "SNOMED CT"
        uuid encounter_id FK
        uuid clinical_case_id FK
        uuid parent_problem_id FK "parent care_record_id"
        string practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    prescription {
        uuid id PK
        uuid patient_id FK
        string product_code "dm+d"
        uuid encounter_id FK
        uuid clinical_case_id FK
        string authorised_by_practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    prescription_issue {
        uuid id PK
        uuid patient_id FK
        uuid prescription_id FK
        date issue_date
        string issued_by_practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    outbound_referral {
        uuid id PK "= coded_entry.care_record_id"
        uuid patient_id FK
        uuid encounter_id FK
        string status
        string referred_to_practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    appointment_practitioner {
        uuid id PK
        uuid appointment_container_id FK
        string practitioner_identifier_value FK "staff.id if medicus-staff-id"
    }
    scheduled_activity {
        string id PK
        string type
        uuid appointment_container_id FK
        uuid appointment_type_id FK
        uuid staff_id FK
        uuid room_id FK
        uuid site_id FK
        datetime start_date_time
    }
```
