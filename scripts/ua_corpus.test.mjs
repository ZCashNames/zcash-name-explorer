// The explorer's address rule (isAddress in js/verify.js) against the prover's corpus: addresses
// zns_core::is_address_valid takes or refuses, emitted by zcash-name-prover
// (script/src/bin/gen_ua_corpus.rs). scripts/fixtures/ua_corpus.json is a byte-for-byte copy of the
// prover's docs/reference/fixtures/ua_corpus.json, the same file the ZCashNames website tests with.
//
// The circuit decodes with the `zcash_address` crate, the explorer with the website's
// js/f4jumble.js: implementations of one rule drift. An explorer stricter than the circuit would
// call a registered name's proof broken; a looser one would only draw a page for an address no
// name can point at, as the leaf's hash binds the address all the same.
//
//   node --test scripts/

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { isAddress } from '../js/verify.js';

const FIXTURE = join(dirname(fileURLToPath(import.meta.url)), 'fixtures', 'ua_corpus.json');
const corpus = JSON.parse(readFileSync(FIXTURE, 'utf8'));

describe('isAddress against the prover\'s address corpus', () => {
    it('has the corpus, with mainnet addresses it takes and ones it refuses', () => {
        assert.ok(corpus.some((c) => c.mainnet) && corpus.some((c) => !c.mainnet));
    });

    for (const c of corpus) {
        it(`${c.mainnet ? 'takes' : 'refuses'} ${c.why}`, () => {
            assert.equal(isAddress(c.addr), c.mainnet, c.addr);
        });
    }
});
