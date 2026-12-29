from backend.model import Configuration, evaluate


def test_reproducible_and_consistent():
    a = evaluate(Configuration(), 2)
    assert a == evaluate(Configuration(), 2)
    assert a["units"] > 0
    assert abs(sum(a["hourly"]) - a["units"]) < 0.5
    assert all(0 <= s["utilization"] <= 100 for s in a["stations"])
    assert all(s["queue"] >= 0 for s in a["stations"])


def test_assembly_upgrade_improves_throughput():
    baseline = evaluate(Configuration(), 3)
    upgrade = evaluate(Configuration((0, 20, 0, 0)), 3)
    assert upgrade["units"] > baseline["units"]
    assert upgrade["cost"] - baseline["cost"] == 8000
    assert upgrade["wait"] < baseline["wait"]


def test_extra_machine_cost():
    assert Configuration(extra_assembly=True).cost() - Configuration().cost() == 18000
