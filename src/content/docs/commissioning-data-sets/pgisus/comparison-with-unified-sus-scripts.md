---
title: "PGISUS and Unified SUS: comparison scripts"
description: SQL scripts that compare HRG codes between PGISUS and Unified SUS, and how to use them.
sidebar:
  label: "Comparison with Unified SUS: scripts"
  order: 2
---

## 1.1. version history

| **Ver.** | **Date**    | **Revised By**  | **Status**    | **Comments**         |
| :------- | :---------- | :-------------- | :------------ | :------------------- |
| 0.1      | 23/05/2025  | Sridhar Peddi | ![Live](https://img.shields.io/badge/Status-Live-green) | Shared by South West London ICB |

## 1.3. Overview

These SQL scripts help compare HRGs from our local PGISUS system with national Unified SUS data. The goal is to see how well they match and find areas we could simplify.

## 1.4. Scripts Included

1. **`combined_hrg_aggregated_comparison_with_rates.sql`**
    * **What it does:** Counts total records, mismatches, and calculates match/mismatch percentages. Gives a summary by Outpatient/Inpatient, Financial Year, and Trust.
    * **Use it for:** Getting an overview of how consistent HRGs are, seeing trends, and comparing Trusts.

1. **`combined_top_mismatched_hrg_pairs.sql`**
    * **What it does:** Lists the actual HRG codes that do not match between the two systems and how often each specific mismatch occurs.
    * **Use it for:** Looking closer at *why* HRGs are different. Helps find common patterns in the mismatches.

## 1.5. Before You Start

* You need access to the `SUS` database. Specifically the tables:
  * `SUS.OP.EncounterDenormalised_DateRange` and
  * `SUS.IP.EncounterDenormalised_DateRange`.
* You will need an SQL tool (like SSMS, DBeaver, etc.) to run these.

## 1.6. How to Use

1. **Open the Script:** Load the `.sql` file you want to use into your SQL tool.
2. **Check Filters (Important!):**
    * **Years:** Inside the script, look for `WHERE dv_FinYear IN (...)`. Change the years if you need to analyse a different period.
    * **Trusts:** Look for `WHERE Organisation_Code_Code_of_Provider IN (...)`. Change the Trust codes if needed.
    * **Table Paths:** Make sure `SUS.OP...` and `SUS.IP...` match your database setup.
3. **Run the Script:** Execute the SQL.
4. **Get Results:** The output will appear in your SQL tool. You can copy this or export it (e.g., to CSV or Excel) for reports or charts.

## 1.7. Understanding the Output:

### 1.7.1. `...aggregated_comparison...sql`

* `DataType`: Outpatient/Inpatient
* `dv_FinYear`: Financial Year
* `Trust`: Trust Code
* `TotalRecords`: Total activity
* `MismatchedRecords`: How many HRGs did not match
* `MatchPercentage`: % of HRGs that matched
* `MismatchRate`: % of HRGs that did NOT match

### 1.7.2. `...top_mismatched_hrg_pairs...sql`

* `DataType`, `DataSource`, `dv_FinYear`, `Trust`: As above
* `SUS_Plus_HRG`: The HRG from Unified SUS
* `PGISUS_dv_HRG`: The HRG from PGISUS
* `CountOfMismatchPair`: How many times this specific pair of different HRGs occurred.
