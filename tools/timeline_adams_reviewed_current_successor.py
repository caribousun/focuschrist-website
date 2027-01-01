"""Exact reviewed current Adams successors; original historical contract is not replaced."""
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = 'docs/owner-integration-contract/adams-reviewed-current-successor.json'
MANIFEST_SHA = '3711fdda0027f9d5506032e3a7054bb5912e2c77d99ddf3826528f1b21c63ec7'
EXPECTED = {
    'timelines/adams-1881-chart.html': ('43f19fc23f4fd17e1c9fdb54003feab2885565c97b1a98abc6aefb092ec06944','447f3943b42ac24f416b5718e57dacdc02d903d2dd4c0e6ee67eba53b2b89c60'),
    'timelines/adams-1881-introduction.html': ('742d429e6a674ce5d47889aab964a6bde60f3509bd9518e159499be6616112be','fb61d6926e282b516079231c9aff7f658bb16374530ae089650b0ab316b78109'),
}
CURRENT_SYSTEM_REF = '../site-system.css?v=sha256-0ccb6509b7d972479358'


def sha(raw):
    return hashlib.sha256(raw).hexdigest()


def restore(route, raw, root=ROOT):
    """Validate actual exact current bytes before reconstructing a historical predecessor."""
    assert route in EXPECTED, 'Unknown reviewed Adams successor'
    root = Path(root).resolve()
    path = root / MANIFEST
    assert not path.is_symlink() and path.resolve().is_relative_to(root)
    manifest_raw = path.read_bytes()
    assert sha(manifest_raw) == MANIFEST_SHA, 'Reviewed Adams successor manifest changed'
    manifest = json.loads(manifest_raw)
    assert manifest['schema'] == 1 and set(manifest['files']) == set(EXPECTED)
    record = manifest['files'][route]
    before, after = EXPECTED[route]
    assert record['before_sha256'] == before and record['after_sha256'] == after
    assert sha(raw) == after, 'Unreviewed current Adams successor source'
    lines = raw.decode('utf-8').split('\n')
    for change in reversed(record['changes']):
        at = change['current_line']
        old, new = change['before'], change['after']
        assert old != new and lines[at:at + len(new)] == new, 'Current Adams successor inverse context changed'
        lines[at:at + len(new)] = old
    previous = '\n'.join(lines).encode('utf-8')
    assert sha(previous) == before, 'Reviewed Adams predecessor reconstruction mismatch'
    return previous
