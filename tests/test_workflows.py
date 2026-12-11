from pathlib import Path
import unittest

from scripts.validate_workflows import validate_directory, validate_workflow_dict


class TestN8nWorkflows(unittest.TestCase):
    def test_all_exported_workflows_are_valid(self) -> None:
        wf_dir = Path(__file__).resolve().parent.parent / "workflows"
        count, errors = validate_directory(wf_dir)
        self.assertEqual(count, 3)
        self.assertEqual(errors, [])

    def test_broken_connection_is_rejected(self) -> None:
        bad = {
            "name": "Broken",
            "nodes": [
                {"id": "1", "name": "Start", "type": "n8n-nodes-base.webhook", "position": [0, 0]}
            ],
            "connections": {
                "Start": {"main": [[{"node": "MissingTarget", "type": "main", "index": 0}]]}
            },
            "settings": {"timezone": "America/Bogota"},
        }
        errors = validate_workflow_dict(bad, "bad.json")
        self.assertTrue(any("MissingTarget" in e for e in errors))

    def test_hardcoded_secret_is_rejected(self) -> None:
        leaky = {
            "name": "Leaky",
            "nodes": [
                {
                    "id": "1",
                    "name": "Start",
                    "type": "n8n-nodes-base.httpRequest",
                    "position": [0, 0],
                    "parameters": {"token": "sk-1234567890abcdefghijklmnop"},
                },
                {"id": "2", "name": "End", "type": "n8n-nodes-base.noOp", "position": [200, 0]},
            ],
            "connections": {"Start": {"main": [[{"node": "End", "type": "main", "index": 0}]]}},
            "settings": {"timezone": "America/Bogota"},
        }
        errors = validate_workflow_dict(leaky, "leaky.json")
        self.assertTrue(any("secret" in e.lower() for e in errors))


if __name__ == "__main__":
    unittest.main()
