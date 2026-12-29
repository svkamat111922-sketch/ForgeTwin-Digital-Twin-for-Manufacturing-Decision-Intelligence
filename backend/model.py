"""Assembly-line discrete-event model. All times are seconds, costs INR per shift."""
from dataclasses import dataclass
from statistics import mean, stdev
import random
import simpy

STATIONS = (
    {"id": "forming", "name": "Forming", "cycle": 42, "rate": 1200, "upgrade": 8},
    {"id": "assembly", "name": "Assembly", "cycle": 60, "rate": 1650, "upgrade": 20},
    {"id": "finishing", "name": "Finishing", "cycle": 48, "rate": 1350, "upgrade": 16},
    {"id": "inspection", "name": "Inspection", "cycle": 40, "rate": 1050, "upgrade": 10},
)
SHIFT_HOURS = 8
BASE_CYCLE = 46
EXTRA_MACHINE_COST = 18000


@dataclass(frozen=True)
class Configuration:
    speeds: tuple[int, ...] = (0, 0, 0, 0)
    extra_assembly: bool = False

    def cost(self):
        return sum(s["rate"] * SHIFT_HOURS for s in STATIONS) + sum(
            s["upgrade"] * p * p for s, p in zip(STATIONS, self.speeds)
        ) + (EXTRA_MACHINE_COST if self.extra_assembly else 0)


def simulate_once(config: Configuration, seed: int):
    env = simpy.Environment()
    resources = [simpy.Resource(env, capacity=2 if i == 1 and config.extra_assembly else 1)
                 for i in range(4)]
    horizon = SHIFT_HOURS * 3600
    # Separate deterministic streams keep arrivals identical across configurations.
    arrivals = random.Random(seed)
    service = [random.Random(seed * 101 + i + 1) for i in range(4)]
    waits = [[] for _ in STATIONS]
    busy = [0.0] * 4
    completions = []
    queue_area = [0.0] * 4
    last_queue_change = [0.0] * 4
    queue_count = [0] * 4

    def change_queue(i, delta):
        queue_area[i] += queue_count[i] * (env.now - last_queue_change[i])
        last_queue_change[i] = env.now
        queue_count[i] += delta

    def part():
        for i, resource in enumerate(resources):
            entered = env.now
            change_queue(i, 1)
            with resource.request() as request:
                yield request
                change_queue(i, -1)
                waits[i].append(env.now - entered)
                cycle = STATIONS[i]["cycle"] / (1 + config.speeds[i] / 100)
                duration = cycle * service[i].uniform(0.85, 1.15)
                busy[i] += min(duration, horizon - env.now)
                yield env.timeout(duration)
        completions.append(env.now)

    def source():
        while True:
            env.process(part())
            yield env.timeout(arrivals.uniform(BASE_CYCLE * .9, BASE_CYCLE * 1.1))

    env.process(source())
    env.run(until=horizon)
    for i in range(4):
        queue_area[i] += queue_count[i] * (horizon - last_queue_change[i])
    return {
        "units": len(completions),
        "hourly": [sum(h * 3600 <= t < (h + 1) * 3600 for t in completions) for h in range(SHIFT_HOURS)],
        "wait": sum(sum(w) for w in waits) / max(1, sum(len(w) for w in waits)),
        "stations": [{"utilization": busy[i] / (horizon * resources[i].capacity) * 100,
                      "queue": queue_area[i] / horizon,
                      "wait": mean(waits[i]) if waits[i] else 0} for i in range(4)],
    }


def evaluate(config: Configuration, replications=8):
    runs = [simulate_once(config, 1000 + n) for n in range(replications)]
    units = mean(r["units"] for r in runs)
    return {
        "units": round(units, 1), "per_hour": round(units / SHIFT_HOURS, 1),
        "wait": round(mean(r["wait"] for r in runs), 1),
        "cost": config.cost(), "cost_per_unit": round(config.cost() / units, 2),
        "unit_sd": round(stdev(r["units"] for r in runs), 1) if replications > 1 else 0,
        "hourly": [round(mean(r["hourly"][h] for r in runs), 1) for h in range(SHIFT_HOURS)],
        "stations": [{"id": s["id"], "name": s["name"],
                      **{k: round(mean(r["stations"][i][k] for r in runs), 1)
                         for k in ("utilization", "queue", "wait")}}
                     for i, s in enumerate(STATIONS)],
        "replications": replications,
    }
