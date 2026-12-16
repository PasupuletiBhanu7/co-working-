# MySQL database

Execute scripts in MySQL Workbench against MySQL Server 8.0.16+: `01_schema.sql`, optionally `02_demo_data.sql` (one time into a fresh schema), optionally `03_app_user.example.sql` after changing the password, then `04_verify.sql`. The seed is a lossless export of the supplied SQLite records (text represented in UTF-8 hex to avoid SQL escaping problems). Dates/timestamps retain the source's ISO string format; monetary fields use DECIMAL. Use a fresh non-demo database and provision accounts securely for production. Do not run demo seed repeatedly or on existing business data.
