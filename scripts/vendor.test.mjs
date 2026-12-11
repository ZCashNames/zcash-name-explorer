// The vendored libraries: js/vendor/ holds exactly the files THIRD_PARTY_NOTICES.md lists, with
// the checksums it gives, bech32 decodes the BIP-173 and BIP-350 test vectors as it should, and
// blake2b gives RFC 7693's answer.
//
//   node --test scripts/

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { bech32, bech32m } from '../js/vendor/bech32.js';
import { blake2b } from '../js/vendor/blake2b.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

describe('js/vendor/', () => {
    it('holds the files THIRD_PARTY_NOTICES.md lists, with their checksums', () => {
        const notices = readFileSync(join(ROOT, 'THIRD_PARTY_NOTICES.md'), 'utf8');
        const listed = new Map([...notices.matchAll(/^([0-9a-f]{64}) {2}(js\/vendor\/\S+)$/gm)].map((m) => [m[2], m[1]]));
        const present = readdirSync(join(ROOT, 'js', 'vendor')).map((f) => 'js/vendor/' + f).sort();
        assert.deepEqual([...listed.keys()].sort(), present);
        for (const [file, sum] of listed) {
            assert.equal(createHash('sha256').update(readFileSync(join(ROOT, file))).digest('hex'), sum, file);
        }
    });
});

describe('bech32 (BIP-173 and BIP-350 test vectors)', () => {
    it('decodes valid strings', () => {
        assert.deepEqual(bech32.decode('A12UEL5L'), { prefix: 'a', words: [] });
        const all = bech32.decode('abcdef1qpzry9x8gf2tvdw0s3jn54khce6mua7lmqqqxw');
        assert.equal(all.prefix, 'abcdef');
        assert.deepEqual(all.words, Array.from({ length: 32 }, (_, i) => i));
        assert.deepEqual(bech32m.decode('A1LQFN3A'), { prefix: 'a', words: [] });
    });

    it('refuses a broken checksum, mixed case and bech32m in place of bech32', () => {
        for (const bad of ['A12UEL5M', 'a12UEL5L', 'A1LQFN3A']) {
            assert.throws(() => bech32.decode(bad), bad);
        }
    });

    it('round-trips a payload as long as a Unified Address\'s, past bech32\'s usual 90 characters', () => {
        // An Orchard receiver (2 + 43 bytes) and the 16 bytes of padding: 61 bytes, 106 characters.
        const bytes = Array.from({ length: 61 }, (_, i) => (i * 37) & 0xff);
        const address = bech32m.encode('u', bech32m.toWords(bytes), 1024);
        assert.equal(address.length, 106);
        assert.throws(() => bech32m.decode(address));
        assert.deepEqual(bech32m.fromWords(bech32m.decode(address, 1024).words), bytes);
    });
});

describe('blake2b', () => {
    const hex = (bytes) => Buffer.from(bytes).toString('hex');

    it('gives RFC 7693\'s BLAKE2b-512 of "abc"', () => {
        assert.equal(hex(blake2b(new TextEncoder().encode('abc'))),
            'ba80a53f981c4d0d6a2797b69f12f6e94c212f14685ac4b74b12bb6fdbffa2d17d87c5392aab792dc252d5de4533cc9518d38aa8dbf1925ab92386edd4009923');
    });

    it('takes a personalization and a shorter digest, as F4Jumble uses it (Python\'s hashlib agrees)', () => {
        const personal = Uint8Array.from([...new TextEncoder().encode('UA_F4Jumble_H'), 1, 0, 0]);
        assert.equal(hex(blake2b(new TextEncoder().encode('abc'), null, 48, null, personal)),
            'dec07e268873fcf26bfb38b21f23ef4cc3440de34d4eb1f6275182789b72725022000f88957132383d041339bc0a889b');
    });
});
