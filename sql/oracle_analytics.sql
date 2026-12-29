-- Run after oracle_schema.sql in the same schema.
CREATE OR REPLACE VIEW ft_scenario_summary AS
SELECT scenario_id, created_at,
       JSON_VALUE(payload, '$.name' RETURNING VARCHAR2(80)) AS scenario_name,
       JSON_VALUE(payload, '$.metrics.units' RETURNING NUMBER) AS shift_units,
       JSON_VALUE(payload, '$.metrics.wait' RETURNING NUMBER) AS avg_queue_seconds,
       JSON_VALUE(payload, '$.metrics.cost' RETURNING NUMBER) AS shift_cost_inr,
       JSON_VALUE(payload, '$.metrics.cost_per_unit' RETURNING NUMBER) AS unit_cost_inr
FROM ft_scenarios;

CREATE OR REPLACE VIEW ft_station_summary AS
SELECT s.scenario_id, j.station_name, j.utilization_pct, j.avg_queue, j.wait_seconds
FROM ft_scenarios s,
     JSON_TABLE(s.payload, '$.metrics.stations[*]'
       COLUMNS (
         station_name VARCHAR2(40) PATH '$.name',
         utilization_pct NUMBER PATH '$.utilization',
         avg_queue NUMBER PATH '$.queue',
         wait_seconds NUMBER PATH '$.wait'
       )) j;
