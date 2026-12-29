-- Run as the application schema owner in the target Oracle database.
CREATE TABLE ft_scenarios (
    scenario_id VARCHAR2(36 CHAR) PRIMARY KEY,
    created_at VARCHAR2(40 CHAR) NOT NULL,
    payload CLOB NOT NULL
);
CREATE INDEX ft_scenarios_created_ix ON ft_scenarios (created_at);
