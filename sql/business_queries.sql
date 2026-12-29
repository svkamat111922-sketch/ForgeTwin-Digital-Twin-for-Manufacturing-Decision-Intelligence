-- Compare saved decisions by throughput and unit economics.
SELECT scenario_name, shift_units, avg_queue_seconds, shift_cost_inr, unit_cost_inr
FROM ft_scenario_summary
ORDER BY shift_units DESC, unit_cost_inr ASC;

-- Identify the most utilized station for each saved scenario.
SELECT scenario_id, station_name, utilization_pct, avg_queue
FROM (
    SELECT scenario_id, station_name, utilization_pct, avg_queue,
           ROW_NUMBER() OVER (
               PARTITION BY scenario_id ORDER BY utilization_pct DESC, station_name
           ) AS utilization_rank
    FROM ft_station_summary
)
WHERE utilization_rank = 1;
