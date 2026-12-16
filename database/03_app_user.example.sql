-- Optional: run as MySQL administrator. Replace CHANGE_ME before executing.
CREATE USER IF NOT EXISTS 'spaceflow_app'@'localhost' IDENTIFIED BY 'CHANGE_ME';
GRANT SELECT, INSERT, UPDATE, DELETE ON spaceflow.* TO 'spaceflow_app'@'localhost';
