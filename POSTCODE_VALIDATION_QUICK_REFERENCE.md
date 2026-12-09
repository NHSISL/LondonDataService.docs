# Postcode Validation Implementation - Quick Reference

## Implementation Status: ✅ COMPLETE

### What Was Added

Three new validation columns have been added to the OLIDS postcode schema to provide comprehensive postcode validation and lifecycle tracking:

| Column Name | Type | Purpose |
|---|---|---|
| `IS_VALID_UK_FORMAT` | BOOLEAN | Validates postcode against strict UK format regex |
| `EXISTS_IN_UKHFD` | BOOLEAN | Flags if postcode exists in UKHFD reference data |
| `POSTCODE_ACTIVATION_YEAR` | INTEGER | Year the postcode was introduced |
| `POSTCODE_TERMINATION_YEAR` | INTEGER | Year the postcode was terminated (NULL = active) |

### Key Files Changed

#### OLIDS_Share Package
1. **New Macros Created:**
   - `macros/adapter/strings/validate_uk_postcode_format.sql` - Dispatcher macro
   - `macros/snowflake/strings/snowflake__validate_uk_postcode_format.sql` - Snowflake implementation
   - `macros/duckdb/strings/duckdb__validate_uk_postcode_format.sql` - DuckDB implementation

2. **Source Definition Updated:**
   - `models/src_ukhfd.yml` - Added UKHFD_POSTCODE source with column descriptions

#### OLIDS_Enrichment Package
1. **Core Model Updated:**
   - `models/Postcode/Postcode_Hash.sql` - Added validation columns and date extraction

2. **Share Views Updated:**
   - `models/Share/PID/Postcode_Hash_PID.sql` - Exposed validation columns
   - `models/Share/Pseudo/Postcode_Hash_Pseudo.sql` - Exposed validation columns

3. **Tests Updated:**
   - `tests/Postcode/Postcode_Hash.yml` - Added/updated unit tests

### Database Support
✅ Snowflake (REGEXP_LIKE)  
✅ DuckDB (REGEXP_MATCHES)

### Validation Regex
Strict UK postcode format pattern:
```
^(?:(?:[A-PR-UWYZ][0-9]{1,2}|[A-PR-UWYZ][A-HK-Y][0-9]{1,2}|[A-PR-UWYZ][0-9][A-HJKSTUW]|[A-PR-UWYZ][A-HK-Y][0-9][ABEHMNPRV-Y])[0-9][ABD-HJLNP-UW-Z]{2}|GIR0AA)$
```

### Unit Tests Included
1. `test_postcode_hash_removes_whitespace` - Basic functionality + new columns
2. `test_postcode_hash_validates_uk_format` - Format validation and year extraction

### SQL Query Examples

**Find all valid, active postcodes:**
```sql
SELECT POSTCODE, LOCAL_AUTHORITY_ORGANISATION
FROM OLIDS_PID.POSTCODE_HASH
WHERE IS_VALID_UK_FORMAT = true
  AND POSTCODE_TERMINATION_YEAR IS NULL
ORDER BY POSTCODE;
```

**Find postcodes terminated in 2024:**
```sql
SELECT POSTCODE, POSTCODE_ACTIVATION_YEAR, POSTCODE_TERMINATION_YEAR
FROM OLIDS_PID.POSTCODE_HASH
WHERE IS_VALID_UK_FORMAT = true
  AND POSTCODE_TERMINATION_YEAR = 2024;
```

**Check postcode lifecycle:**
```sql
SELECT 
  POSTCODE,
  POSTCODE_ACTIVATION_YEAR,
  POSTCODE_TERMINATION_YEAR,
  CASE WHEN POSTCODE_TERMINATION_YEAR IS NULL THEN 'ACTIVE' ELSE 'TERMINATED' END as STATUS
FROM OLIDS_PID.POSTCODE_HASH
WHERE IS_VALID_UK_FORMAT = true
ORDER BY POSTCODE;
```

### Backward Compatibility
✅ All new columns are additive - existing queries will continue to work  
✅ No breaking changes to existing schema  
✅ No changes to existing column definitions

### Documentation
📄 Full documentation available in: `Datasets/POSTCODE_VALIDATION_IMPLEMENTATION.md`

### Next Steps for Deployment
1. Run dbt deps to install OLIDS_Share package updates
2. Run dbt test to validate unit tests
3. Run dbt build to deploy models and views
4. Verify new columns are populated in target databases

### Notes
- Postcodes are formatted to remove whitespace before validation
- Format validation is performed on already-formatted postcodes
- Termination year is extracted as INTEGER (YYYY format) for consistency
- NULL values in POSTCODE_TERMINATION_YEAR indicate active postcodes
