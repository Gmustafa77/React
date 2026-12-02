import { test } from "node:test";
import assert from "node:assert/strict";
import { compareValues, formatCell, formatDate, formatNumber, sprintf, toCsv } from "../src/utils/format.js";
import { findNode, mergeStale, mergeTree } from "../src/utils/tree.js";
import { encodeWav } from "../src/utils/wav.js";
import { metaFor } from "../src/utils/pages.js";

test("printf formats used by st.column_config", () => {
  assert.equal(sprintf("%.1f%%", 12.345), "12.3%");
  assert.equal(sprintf("%.2f%%", 7), "7.00%");
  assert.equal(sprintf("%d d", 41.6), "41 d");
  assert.equal(sprintf("%.3f", 0.12345), "0.123");
  assert.equal(sprintf("%.0f", 1500000.4), "1500000");
  assert.equal(sprintf("%.1f", null), "");
});

test("default number display", () => {
  assert.equal(formatNumber(1234567), "1,234,567");
  assert.equal(formatNumber(1234.56789), "1,234.5679");
  assert.equal(formatNumber(0.5, "%.1f%%"), "0.5%");
  assert.equal(formatNumber(null), "");
});

test("cells and dates", () => {
  assert.equal(formatCell(3, { kind: "integer" }, { type: "number", format: "%d" }), "3");
  assert.equal(formatCell(true, { kind: "bool" }, undefined), "true");
  assert.equal(formatDate("2025-03-04", "DD MMM YYYY", "date"), "04 Mar 2025");
});

test("sorting and csv", () => {
  assert.ok(compareValues(2, 10) < 0);
  assert.ok(compareValues("a2", "a10") < 0);
  assert.ok(compareValues(null, 1) > 0);
  assert.equal(toCsv([{ name: "A" }, { name: "B,C" }], [[1, 'x"y'], [null, "z"]]), 'A,"B,C"\n1,"x""y"\n,z');
});

test("stale merge keeps previous elements after the streamed ones", () => {
  const prev = { id: "main", t: "main", p: {}, c: [{ id: "a", t: "markdown", p: {}, c: [] }, { id: "b", t: "markdown", p: {}, c: [] }, { id: "c", t: "plotly", p: {}, c: [] }] };
  const fresh = { id: "main", t: "main", p: {}, c: [{ id: "a", t: "markdown", p: { x: 1 }, c: [] }] };
  const merged = mergeStale(fresh, prev);
  assert.deepEqual(merged.c.map((n) => [n.id, !!n.stale]), [["a", false], ["b", true], ["c", true]]);
  const tree = mergeTree({ main: fresh, sidebar: { id: "sidebar", c: [] } }, { main: prev, sidebar: { id: "sidebar", c: [] } });
  assert.equal(findNode(tree.main, (n) => n.t === "plotly").id, "c");
});

test("wav encoder writes a valid 16-bit PCM header", () => {
  const buf = encodeWav(new Float32Array([0, 0.5, -0.5, 1]), 16000);
  const v = new DataView(buf);
  const tag = (o) => String.fromCharCode(...new Uint8Array(buf, o, 4));
  assert.equal(tag(0), "RIFF");
  assert.equal(tag(8), "WAVE");
  assert.equal(v.getUint32(24, true), 16000);
  assert.equal(buf.byteLength, 44 + 8);
});

test("navigation metadata falls back for unknown pages", () => {
  assert.equal(metaFor({ path: "risk", url_path: "risk" }).icon, "shield");
  assert.equal(metaFor({ path: "assistant", url_path: "" }).icon, "sparkles");
  assert.equal(metaFor({ path: "new-page", url_path: "new-page" }).icon, null);
});
