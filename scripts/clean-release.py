"""Normalize Rust diagnostic prefixes in an unsigned x64 release before NSIS packaging."""
import re
import struct
import sys
from pathlib import Path


def normalize(path):
    data = path.read_bytes()
    pe = struct.unpack_from('<I', data, 60)[0]
    if data[pe:pe + 6] != b'PE\0\0\x64\x86':
        raise ValueError('Expected x64 PE')
    optional = pe + 24
    if any(struct.unpack_from('<II', data, optional + 112 + 32)) or any(data[optional + 64:optional + 68]):
        raise ValueError('Run before signing and checksum generation')
    table = optional + struct.unpack_from('<H', data, pe + 20)[0]
    sections = struct.unpack_from('<H', data, pe + 6)[0]
    for i in range(sections):
        entry = table + i * 40
        name, _, _, size, start = struct.unpack_from('<8sIIII', data, entry)
        if name != b'.rdata\0\0':
            continue
        flags = struct.unpack_from('<I', data, entry + 36)[0]
        if flags & 0xa0000000 or start + size > len(data):
            raise ValueError('Expected read-only data')
        break
    else:
        raise ValueError('Missing read-only data')

    # Precompiled std has its own virtual paths. Preserve byte lengths because
    # Rust stores string slices with explicit lengths, sometimes sharing suffixes.
    section = data[start:start + size]
    for pattern, label in [
        (rb'/(?:rustc|std)/[a-f0-9]{40}/library/', b'std/'),
        (rb'[/\\]cargo[/\\]registry[/\\][a-f0-9]{16}[/\\]', b'lib/'),
        (rb'/deps[/\\]index\.crates\.io-[a-f0-9]+[/\\]', b'lib/'),
    ]:
        section, count = re.subn(pattern, lambda m: label.rjust(len(m[0])), section)
        print(label.decode(), count)
    if len(section) != size:
        raise ValueError('Invalid section size')
    result = data[:start] + section + data[start + size:]
    for encoding in ('utf-8', 'utf-16-le'):
        lower = result.lower().replace(b'\\', b'/')
        for tag in (Path.home().name.lower(), ':/users/', 'cargo/registry/', 'index.crates.io-', '/rustc/'):
            if tag.encode(encoding) in lower:
                raise ValueError('Residual path. Rebuild all crates with --remap-path-prefix')
    if data != result:
        path.write_bytes(result)
    print('Only fixed-length read-only data changed. Code and resources identical.')


if __name__ == '__main__':
    normalize(Path(sys.argv[1]))
