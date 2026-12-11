"""
n8n Workflow JSON Schema, Graph Connectivity & Secret Hygiene Validator
-----------------------------------------------------------------------
Validates all exported workflow JSON files in `workflows/` to ensure they
are importable into n8n, free of broken connections, and free of hardcoded
credentials.
"""

from __future__ import annotations

import json
from pathlib import Path
import re
import sys

SECRET_PATTERNS = [
    re.compile(r"sk-[A-Za-z0-9]{20,}"),
    re.compile(r"xox[baprs]-[A-Za-z0-9-]{10,}"),
    re.compile(r"AKIA[0-9A-Z]{16}"),
]


def validate_workflow_dict(data: dict, filename: str = "workflow.json") -> list[str]:
    errors: list[str] = []

    if not isinstance(data.get("name"), str) or not data["name"].strip():
        errors.append(f"{filename}: missing non-empty 'name'.")

    nodes = data.get("nodes")
    if not isinstance(nodes, list) or not nodes:
        errors.append(f"{filename}: 'nodes' must be a non-empty list.")
        return errors

    seen_ids: set[str] = set()
    node_names: set[str] = set()
    for idx, node in enumerate(nodes):
        nid = node.get("id")
        nname = node.get("name")
        ntype = node.get("type")
        pos = node.get("position")

        if not nid or not isinstance(nid, str):
            errors.append(f"{filename}: node[{idx}] missing string 'id'.")
        elif nid in seen_ids:
            errors.append(f"{filename}: duplicate node id '{nid}'.")
        else:
            seen_ids.add(nid)

        if not nname or not isinstance(nname, str):
            errors.append(f"{filename}: node[{idx}] missing string 'name'.")
        elif nname in node_names:
            errors.append(f"{filename}: duplicate node name '{nname}'.")
        else:
            node_names.add(nname)

        if not ntype or not isinstance(ntype, str):
            errors.append(f"{filename}: node '{nname}' missing 'type'.")

        if not isinstance(pos, list) or len(pos) != 2:
            errors.append(f"{filename}: node '{nname}' position must be [x, y].")

    connections = data.get("connections")
    if not isinstance(connections, dict) or not connections:
        errors.append(f"{filename}: 'connections' must be a non-empty object.")
    else:
        for src_name, port_map in connections.items():
            if src_name not in node_names:
                errors.append(f"{filename}: connection source '{src_name}' does not exist in nodes.")
                continue
            for branch_list in port_map.get("main", []):
                for edge in branch_list:
                    target = edge.get("node")
                    if target not in node_names:
                        errors.append(f"{filename}: connection target '{target}' from '{src_name}' does not exist.")

    settings = data.get("settings", {})
    if settings.get("timezone") != "America/Bogota":
        errors.append(f"{filename}: expected settings.timezone == 'America/Bogota'.")

    raw_dump = json.dumps(data)
    for pat in SECRET_PATTERNS:
        if pat.search(raw_dump):
            errors.append(f"{filename}: potential hardcoded secret matched pattern {pat.pattern}.")

    return errors


def validate_directory(workflows_dir: Path) -> tuple[int, list[str]]:
    files = sorted(workflows_dir.glob("*.json"))
    all_errors: list[str] = []
    if not files:
        return 0, [f"No .json workflow files found in {workflows_dir}"]

    for wf_path in files:
        try:
            payload = json.loads(wf_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            all_errors.append(f"{wf_path.name}: invalid JSON ({exc})")
            continue
        all_errors.extend(validate_workflow_dict(payload, wf_path.name))

    return len(files), all_errors


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    count, errors = validate_directory(root / "workflows")
    if errors:
        for err in errors:
            print(f"[ERROR] {err}", file=sys.stderr)
        sys.exit(1)
    print(f"[OK] Validated {count} n8n workflow(s) cleanly (schema, graph & secret hygiene).")


if __name__ == "__main__":
    main()
