"""Enumerate a bounded intervention space, then select with CP-SAT."""
from functools import lru_cache
from itertools import product
from .model import Configuration, evaluate, STATIONS


@lru_cache(maxsize=1)
def candidates():
    result = []
    for assembly, finishing, extra in product((0, 10, 20, 30), (0, 10, 20), (False, True)):
        config = Configuration((0, assembly, finishing, 0), extra)
        result.append({"speeds": list(config.speeds), "extra_assembly": extra,
                       "metrics": evaluate(config, 6)})
    return result


def optimize(budget):
    from ortools.sat.python import cp_model
    from sklearn.linear_model import Ridge
    from sklearn.model_selection import KFold, cross_val_score
    import numpy as np

    options = candidates()
    base = options[0]["metrics"]["cost"]
    model = cp_model.CpModel()
    selected = [model.new_bool_var(f"option_{i}") for i in range(len(options))]
    model.add_exactly_one(selected)
    increments = [o["metrics"]["cost"] - base for o in options]
    model.add(sum(v * c for v, c in zip(selected, increments)) <= budget)
    # Lexicographic preference: throughput, then lower incremental cost.
    model.maximize(sum(v * (round(o["metrics"]["units"] * 10) * (max(increments) + 1) - c)
                       for v, o, c in zip(selected, options, increments)))
    solver = cp_model.CpSolver()
    solver.parameters.num_search_workers = 1
    status = solver.solve(model)
    index = next(i for i, v in enumerate(selected) if solver.value(v))
    # Cross-validated surrogate is diagnostic only. Selection uses DES results.
    x = np.array([[o["speeds"][1], o["speeds"][2], int(o["extra_assembly"])] for o in options])
    y = np.array([o["metrics"]["units"] for o in options])
    scores = -cross_val_score(Ridge(alpha=1.0), x, y,
                              cv=KFold(n_splits=4, shuffle=True, random_state=42),
                              scoring="neg_mean_absolute_error")
    frontier = []
    best = -1
    for o in sorted(options, key=lambda x: (x["metrics"]["cost"], -x["metrics"]["units"])):
        if o["metrics"]["units"] > best:
            frontier.append(o)
            best = o["metrics"]["units"]
    return {"recommendation": options[index], "frontier": frontier, "evaluated": len(options),
            "solver_status": solver.status_name(status), "surrogate_mae": round(float(scores.mean()), 1),
            "budget": budget, "incremental_cost": increments[index]}
