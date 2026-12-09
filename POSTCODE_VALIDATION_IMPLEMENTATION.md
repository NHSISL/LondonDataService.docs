# Postcode Validation Flags Implementation for OLIDS Schema

## Overview

This implementation adds three new validation columns to the OLIDS postcode schema that provide comprehensive information about postcode validity, existence, and lifecycle:

1. **IS_VALID_UK_FORMAT** - Validates against strict UK postcode format regex
2. **EXISTS_IN_UKHFD** - Indicates if postcode exists in UKHFD reference data
3. **POSTCODE_ACTIVATION_YEAR** - Year the postcode was introduced
4. **POSTCODE_TERMINATION_YEAR** - Year the postcode was terminated (NULL if still active)

## Files Modified

### 1. OLIDS Share Package (`LondonDataServices.OLIDS_Share`)

#### Updated Source Definition
- **File**: `OLIDS_Share/models/src_ukhfd.yml`
- **Change**: Added new `UKHFD_POSTCODE` source definition
- **Details**:
  - Maps to `UKHFD.ODS.dim_Postcode_Grid_Refs_Eng_Wal_Sco_And_NI_SCD` table
  - Includes column descriptions for all key postcode fields
  - Supports both Snowflake and DuckDB databases via templated configuration

#### New Macro: UK Postcode Format Validation
- **Adapter Dispatcher**: `macros/adapter/strings/validate_uk_postcode_format.sql`
  - Dispatches validation to database-specific implementations
  - Uses strict UK postcode regex pattern

- **Snowflake Implementation**: `macros/snowflake/strings/snowflake__validate_uk_postcode_format.sql`
  - Uses Snowflake's `REGEXP_LIKE()` function
  - Pattern: `^(?:(?:[A-PR-UWYZ][0-9]{1,2}|[A-PR-UWYZ][A-HK-Y][0-9]{1,2}|[A-PR-UWYZ][0-9][A-HJKSTUW]|[A-PR-UWYZ][A-HK-Y][0-9][ABEHMNPRV-Y])[0-9][ABD-HJLNP-UW-Z]{2}|GIR0AA)$`

- **DuckDB Implementation**: `macros/duckdb/strings/duckdb__validate_uk_postcode_format.sql`
  - Uses DuckDB's `REGEXP_MATCHES()` function
  - Same strict UK postcode regex pattern as Snowflake

### 2. OLIDS Enrichment Package (`LondonDataservices.Transform.OLIDS_Enrichment`)

#### Updated Postcode Model
- **File**: `OLIDS_Enrichment/models/Postcode/Postcode_Hash.sql`
- **Changes**:
  - Added `Date_of_Introduction` and `Date_of_Termination` from source data
  - Added four new validation columns in postcode_data CTE
  - Updated final SELECT to include new columns
  - Enhanced documentation with new column descriptions

#### Updated Share Views
- **Files**:
  - `OLIDS_Enrichment/models/Share/PID/Postcode_Hash_PID.sql`
  - `OLIDS_Enrichment/models/Share/Pseudo/Postcode_Hash_Pseudo.sql`
- **Changes**: Added the four new validation columns to SELECT clause

#### Updated Unit Tests
- **File**: `OLIDS_Enrichment/tests/Postcode/Postcode_Hash.yml`
- **Changes**:
  - Updated test data to include date fields: `Date_of_Introduction` and `Date_of_Termination`
  - Updated source reference from `source('UKHFD', ...)` to `source('UKHFD_POSTCODE', ...)`
  - Added expectations for new validation columns
  - Added new test case: `test_postcode_hash_validates_uk_format`
    - Tests both valid postcodes (SW1A1AA, B338TH)
    - Verifies format validation and year extraction

## Validation Rules

### UK Postcode Format Validation

The strict regex pattern validates that postcodes conform to the official UK postcode format:

```regex
^(?:(?:[A-PR-UWYZ][0-9]{1,2}|[A-PR-UWYZ][A-HK-Y][0-9]{1,2}|[A-PR-UWYZ][0-9][A-HJKSTUW]|[A-PR-UWYZ][A-HK-Y][0-9][ABEHMNPRV-Y])[0-9][ABD-HJLNP-UW-Z]{2}|GIR0AA)$
```

**Pattern breakdown**:
- Outcode variations (positions 1-4):
  - `[A-PR-UWYZ][0-9]{1,2}` - Letter followed by 1-2 digits
  - `[A-PR-UWYZ][A-HK-Y][0-9]{1,2}` - 2 letters followed by 1-2 digits
  - `[A-PR-UWYZ][0-9][A-HJKSTUW]` - Letter-Digit-Letter
  - `[A-PR-UWYZ][A-HK-Y][0-9][ABEHMNPRV-Y]` - 2 letters-Digit-Letter
- Incode (positions 5-7):
  - `[0-9][ABD-HJLNP-UW-Z]{2}` - Digit followed by 2 letters (excluding C, I, J, K, M, O, Q, S, X, Z)
- Special case: `GIR0AA` - The unique GIROBANK postcode

### Postcode Existence (EXISTS_IN_UKHFD)

A postcode is flagged as `true` for EXISTS_IN_UKHFD if it appears in the UKHFD reference data and meets the following criteria:
- Record has `Is_Latest = true`
- Postcode successfully extracted from source data

**Note**: Currently, only postcodes present in UKHFD are included in this table. Invalid or non-existent postcodes would need separate handling if they should be tracked.

### Postcode Lifecycle (Activation and Termination Years)

- **POSTCODE_ACTIVATION_YEAR**: Extracted from `Date_of_Introduction` field
  - Shows the year a postcode was introduced to the postal system
  - Extracted using the `year()` function (database-agnostic)

- **POSTCODE_TERMINATION_YEAR**: Extracted from `Date_of_Termination` field
  - Shows the year a postcode was withdrawn from use
  - NULL if the postcode is still active
  - Extracted using the `year()` function (database-agnostic)

## Example Usage

### Query Valid and Active Postcodes
```sql
SELECT 
  POSTCODE,
  OUTCODE,
  POSTCODE_ACTIVATION_YEAR,
  POSTCODE_TERMINATION_YEAR,
  CASE 
    WHEN POSTCODE_TERMINATION_YEAR IS NULL THEN 'ACTIVE'
    ELSE 'TERMINATED'
  END as STATUS
FROM OLIDS_PID.POSTCODE_HASH
WHERE IS_VALID_UK_FORMAT = true
  AND EXISTS_IN_UKHFD = true
  AND POSTCODE_TERMINATION_YEAR IS NULL
ORDER BY POSTCODE;
```

### Find Postcodes Terminated in a Specific Year
```sql
SELECT 
  POSTCODE,
  LOCAL_AUTHORITY_ORGANISATION,
  POSTCODE_ACTIVATION_YEAR,
  POSTCODE_TERMINATION_YEAR
FROM OLIDS_PID.POSTCODE_HASH
WHERE IS_VALID_UK_FORMAT = true
  AND POSTCODE_TERMINATION_YEAR = 2024
ORDER BY POSTCODE;
```

### Identify Historically Valid Postcodes
```sql
SELECT 
  POSTCODE,
  POSTCODE_ACTIVATION_YEAR,
  POSTCODE_TERMINATION_YEAR,
  (POSTCODE_TERMINATION_YEAR - POSTCODE_ACTIVATION_YEAR) as YEARS_IN_USE
FROM OLIDS_PID.POSTCODE_HASH
WHERE IS_VALID_UK_FORMAT = true
ORDER BY POSTCODE_ACTIVATION_YEAR DESC;
```

## Testing

The implementation includes unit tests covering:

1. **Basic Functionality** (`test_postcode_hash_removes_whitespace`)
   - Verifies whitespace removal
   - Verifies outcode extraction
   - Checks new validation columns are populated

2. **Format Validation** (`test_postcode_hash_validates_uk_format`)
   - Tests valid postcodes (SW1A1AA, B338TH) return `IS_VALID_UK_FORMAT = true`
   - Verifies year extraction from dates
   - Tests both active and terminated postcodes

## Schema Changes Summary

### Postcode_Hash Table (REFERENCE.POSTCODE_HASH)

| Column | Type | Description | New |
|--------|------|-------------|-----|
| POSTCODE | VARCHAR | Formatted postcode | No |
| OUTCODE | VARCHAR | First 4 characters of postcode | No |
| LOCAL_AUTHORITY_ORGANISATION | VARCHAR | Local authority code | No |
| PRIMARY_CARE_ORGANISATION | VARCHAR | Primary care org code | No |
| YR2011_LSOA | VARCHAR | 2011 LSOA code | No |
| YR2021_LSOA | VARCHAR | 2021 LSOA code | No |
| YR2011_MSOA | VARCHAR | 2011 MSOA code | No |
| YR2021_MSOA | VARCHAR | 2021 MSOA code | No |
| WARD | VARCHAR | Electoral ward/division | No |
| **IS_VALID_UK_FORMAT** | **BOOLEAN** | **Validates against strict UK postcode regex** | **Yes** |
| **EXISTS_IN_UKHFD** | **BOOLEAN** | **Indicates postcode exists in UKHFD reference data** | **Yes** |
| **POSTCODE_ACTIVATION_YEAR** | **INTEGER** | **Year postcode was introduced** | **Yes** |
| **POSTCODE_TERMINATION_YEAR** | **INTEGER** | **Year postcode was terminated (NULL if active)** | **Yes** |
| VERSION | VARCHAR | Month/year of import | No |
| LAST_UPDATED | TIMESTAMP | Last update timestamp | No |

### Share Views

Both `OLIDS_PID.POSTCODE_HASH` and `OLIDS_PSEUDO.POSTCODE_HASH` now include the four new validation columns.

## Future Enhancements

Potential future improvements:

1. **Invalid Postcode Tracking**: Create a separate table for postcodes that exist in operational systems but are not in UKHFD
2. **Postcode Quality Scores**: Add confidence scores based on data freshness and validation age
3. **Cross-Reference Analysis**: Compare with other postcode sources (PAF, NSPL, etc.)
4. **Historical Tracking**: Maintain change history of postcode activations/terminations
5. **Performance Analysis**: Track query patterns to optimize common postcode lookups

## Migration Notes

- **Backward Compatibility**: New columns are additive - existing code querying previous columns will continue to work
- **Data Type Considerations**: POSTCODE_ACTIVATION_YEAR and POSTCODE_TERMINATION_YEAR are integers (YYYY format) for consistency and performance
- **NULL Handling**: POSTCODE_TERMINATION_YEAR is NULL for active postcodes; applications should handle this explicitly
- **Performance Impact**: The regex validation uses standard database functions; no performance degradation expected

## Support and Questions

For questions about postcode validation implementation, refer to:
- Postcode_Hash model documentation
- UKHFD source data documentation
- Unit test cases for validation examples
