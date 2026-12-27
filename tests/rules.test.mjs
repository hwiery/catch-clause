// Run: node --test "tests/*.test.mjs"
import assert from "node:assert/strict";
import test from "node:test";
import { CatchClause } from "../rules.js";
import { SAMPLES } from "../samples.js";

const NOW = Date.parse("2026-12-27T00:00:00Z");
const PAD = " This line only makes the text long enough to check.";
const kinds = (text) => { const r = CatchClause.analyse(text + PAD); assert.ok(r.ok); return r.findings.map((f) => `${f.topic}.${f.kind}`); };
const sample = (id) => CatchClause.analyse(SAMPLES.find((s) => s.id === id).text);

const CASES = [
  ["There is no entry fee.", ["fee.free"], ["fee.charged"]],
  ["Entry is free of charge.", ["fee.free"], ["fee.charged"]],
  ["An entry fee of $15 applies.", ["fee.charged"], ["fee.free"]],
  ["AI-generated work is prohibited.", ["ai.banned"], ["ai.allowed"]],
  ["AI tools are not prohibited.", [], ["ai.banned"]],
  ["We do not accept entries made with AI.", ["ai.banned"], []],
  ["AI tools are allowed.", ["ai.allowed"], ["ai.banned"]],
  ["Entries that use AI without disclosing it will be disqualified.", ["ai.disclose"], ["ai.banned"]],
  ["Entrants retain copyright in their work.", ["rights.kept"], ["rights.transfer_win", "rights.transfer_all"]],
  ["Winners assign all rights to the sponsor.", ["rights.transfer_win"], ["rights.transfer_all"]],
  ["All submissions become the property of the sponsor.", ["rights.transfer_all"], ["rights.transfer_win"]],
  ["You grant us a non-exclusive licence to display the work.", ["rights.license"], ["rights.exclusive"]],
  ["Simultaneous submissions are welcome.", ["simultaneous.allowed"], ["simultaneous.banned"]],
  ["No simultaneous submissions.", ["simultaneous.banned"], ["simultaneous.allowed"]],
  ["Entrants must be 18 or older.", ["age.min"], ["age.max"]],
  ["Open to writers under 30.", ["age.max"], ["age.min"]],
  ["Stories must be under 50 pages.", [], ["age.max"]],
  ["We are open to students and professionals.", [], ["student.required"]],
  ["受賞作品の著作権は主催者に帰属します。", ["rights.transfer_win"], ["rights.kept"]],
  ["受賞作品の著作権は作者に帰属します。", ["rights.kept"], ["rights.transfer_win"]],
  ["AI生成作品は応募できません。", ["ai.banned"], []],
  // Misreadings found by running the engine on 242 real Japanese call listings.
  ["応募は小学生以上の方に限ります。", [], ["student.required"]],
  ["学校名・学年（学生のみ）を明記してください。", [], ["student.required"]],
  ["応募は大学生に限ります。", ["student.required"], []],
  ["生成AIの補助的な使用は不可とはしません。", ["ai.limited"], ["ai.banned"]],
  ["生成AIの使用が発覚した場合は、受賞後でも取り消しとなる可能性があります。", [], ["ai.allowed"]],
  ["生成AIの利用により第三者の権利を侵害すると判断した作品は選考対象外とします。", [], ["ai.banned", "ai.allowed"]],
  ["文章作成のために生成AIを使うことは可能です。", ["ai.allowed"], ["ai.banned"]],
  ["応募料の記載なし。", [], ["fee.charged"]],
  ["応募料は2,000円です。", ["fee.charged"], ["fee.free"]],
  ["초등학생 이상 누구나 대상입니다.", [], ["student.required"]],
  ["응모자격은 국적 제한 없음, 참가비는 무료입니다. 수상작의 저작권은 주최기관에 귀속됩니다.", ["fee.free", "residence.open", "rights.transfer_win"], ["rights.kept"]],
  ["생성형 AI 사용 작품은 제외됩니다. 미발표 작품이어야 하며 중복 응모 불가합니다.", ["ai.banned", "unpublished.required", "simultaneous.banned"], []],
];
for (const [text, yes, no] of CASES) {
  test(`reads: ${text}`, () => {
    const found = kinds(text);
    for (const k of yes) assert.ok(found.includes(k), `${k} missing from ${found}`);
    for (const k of no) assert.ok(!found.includes(k), `${k} should not be in ${found}`);
  });
}
test("quotes are exact and carry the right line", () => {
  for (const s of SAMPLES) for (const f of CatchClause.analyse(s.text).findings) {
    assert.equal(s.text.slice(f.start, f.end), f.quote);
    assert.ok(s.text.split("\n")[f.line - 1].includes(f.quote));
  }
});
test("deadlines turn into UTC, with summer time", () => {
  assert.equal(sample("poster").deadline.utc, "2027-03-15T03:59:00.000Z");
  assert.equal(sample("manga").deadline.utc, "2027-03-31T14:59:00.000Z");
  assert.equal(sample("story").deadline.utc, null);
  const winter = CatchClause.analyse(`Deadline: January 11, 2027 at 11:00 am Eastern Time.${PAD}`);
  assert.equal(winter.deadline.utc, "2027-01-11T16:00:00.000Z");
});
test("the announcement date is not the deadline", () => {
  assert.equal(CatchClause.analyse(`Winners are announced on 5 May 2027. Entries close 1 April 2027 at 17:00 GMT.${PAD}`).deadline.date, "2027-04-01");
});
test("the same rules give different verdicts to different people", () => {
  assert.equal(CatchClause.compare(sample("story"), { usesAi: true }, NOW).verdict, "stop");
  assert.deepEqual(CatchClause.compare(sample("story"), { usesAi: false, paysFees: true }, NOW).stops, []);
  assert.equal(CatchClause.compare(sample("poster"), { age: 17 }, NOW).verdict, "stop");
  assert.equal(CatchClause.compare(sample("poster"), {}, Date.parse("2027-04-01")).stops[0].topic, "deadline");
});
test("silence is reported and asked about, never filled in", () => {
  const r = sample("poster");
  assert.deepEqual(r.notStated, ["simultaneous"]);
  assert.match(CatchClause.questions(r), /another contest/);
  assert.equal(CatchClause.questions(sample("manga")), "");
});
test("bad input is refused", () => {
  assert.equal(CatchClause.analyse("").ok, false);
  assert.equal(CatchClause.analyse("a".repeat(60001)).ok, false);
});
