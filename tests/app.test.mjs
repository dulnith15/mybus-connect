import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { filterRecords, parseRecords } from "../app.js";

const source = await readFile(new URL("../data/timetables.txt", import.meta.url), "utf8");
const records = parseRecords(source);

test("indexes each unique timetable heading and preserves the source text", () => {
  assert.equal(records.length, 47);
  assert.equal(records[0].id, "LBG-221");
  assert.equal(records.at(-1).id, "LBG-267");
  assert.match(records.find(record => record.id === "LBG-225").text, /JANAKA EXPRESS/u);
});

test("searches for origin, destination, and keyword together", () => {
  const results = filterRecords(records, { from: "ගාල්ල", to: "කතරගම", keyword: "07:10 AM" });
  assert.deepEqual(results.map(record => record.id), ["LBG-225"]);
});

test("keeps records without times searchable and counts only listed times", () => {
  const missing = records.find(record => record.id === "LBG-221");
  assert.equal(missing.timeCount, 0);
  assert.deepEqual(filterRecords(records, { keyword: "TRUST LANKA" }).map(record => record.id), ["LBG-221"]);
});
