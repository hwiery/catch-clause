// Catch Clause rule engine. Pure functions, no DOM, no network: the page, the agent's
// actions, the bridge for other agent sites and the tests all call this one module.
// It finds clauses by pattern in English, Japanese and Korean rules and always returns the
// exact sentence it relied on. It never guesses: a topic with no sentence is "not stated".

/** The topics an entrant must know, with the question to ask when the rules are silent. */
export const TOPICS = {
  deadline: { label: "Deadline", ask: "What is the exact closing date and time, and in which time zone?" },
  fee: { label: "Entry fee", ask: "Is there any fee to enter, or any later cost for winners or finalists?" },
  prize: { label: "Prize", ask: "What exactly do winners receive, and how is it paid to someone abroad?" },
  age: { label: "Age", ask: "Is there a minimum or maximum age for entrants?" },
  residence: { label: "Residence", ask: "Can people living in any country enter and receive the prize?" },
  student: { label: "Student status", ask: "" },
  ai: { label: "AI use", ask: "May entrants use AI tools, and must they say which ones and how?" },
  rights: { label: "Rights", ask: "Who owns an entry after submission, for winners and for everyone else?" },
  unpublished: { label: "Unpublished work", ask: "Does the work have to be unpublished, and does a personal site or social post count as published?" },
  simultaneous: { label: "Entering elsewhere", ask: "May the same work be entered in another contest while you decide?" },
  limit: { label: "Entries per person", ask: "" },
  identity: { label: "ID documents", ask: "" },
  account: { label: "Account needed", ask: "" },
  post: { label: "Paper entry", ask: "" },
  vote: { label: "Public vote", ask: "" },
  attend: { label: "Attendance", ask: "" },
};

/** Topics every set of rules should cover. Silence here becomes a question for the organiser. */
export const EXPECTED = ["deadline", "fee", "prize", "residence", "ai", "rights", "unpublished", "simultaneous"];

// Each rule: topic, kind, pattern, optional "unless" (sentence is about something else) and
// the plain meaning. The first matching rule of a topic wins inside one sentence.
const RULES = [
  // Fees
  ["fee", "free", /\b(no|without( an?y?)?|zero) (entry |entrance |submission |participation |registration |application )?(fee|charge|cost|purchase or payment)s?\b|\bfree (of charge|to enter|entry|to participate)\b|\bentry is free\b|\bfee[- ]free\b|参加費(は|：|:)?\s*(無料|不要|なし)|応募(料|費用?)?(は|：|:)?\s*無料|無料で(ご)?(応募|参加)|(참가비|응모료|출품료|접수비)(는|은|:)?\s*(없|무료)|무료로?\s*(참가|응모)/i, null, "Free to enter."],
  ["fee", "charged", /\b(entry|entrance|submission|participation|registration|application|reading|admin(istration)?|processing) (fee|charge)s?\b|\bfee of\b|[$€£¥₩]\s?\d[\d,.]* (per|for each) (entry|work|submission|poem|image)|(参加費|出品料|応募料|審査料)|(참가비|출품료|응모료|접수비|심사비)/i, /refund.*only|(参加費|出品料|応募料|審査料)[^。]{0,12}(記載|明記|記述)[^。]{0,4}(なし|ない|ありません)/i, "You pay to enter."],
  // AI
  ["ai", "banned", /\b(not?|never|cannot|can't|must not|may not|ineligible|disqualif\w+|prohibit\w*|forbidden|reject\w*|exclud\w+|without)\b[^.]{0,90}\b(AI|artificial intelligence|machine[- ]generated)\b|\b(AI|artificial intelligence|machine[- ]generated)\b[^.]{0,90}\b(not (be )?(allowed|accepted|permitted|eligible|considered)|ineligible|prohibited|forbidden|disqualif\w+|rejected|excluded|banned)\b|(生成)?AI[^。]{0,60}(禁止|不可|対象外|できません|認めません|失格|使用していない)|(생성형?\s*)?AI[^.]{0,60}(금지|불가|제외|실격|사용하지 않)/i, /\b(not (prohibited|banned|forbidden)|no restriction)|\bif\b[^.]{0,60}(disclos|declar|stat)|without (disclos|declar|stating)|unless[^.]{0,50}(disclos|declar)|明記|기재|not required|(不可|禁止)(と|に)?は(し|いた|され)|権利(等)?(を|の)侵害|著作権侵害|AI生成作品[」』]?の対象外/i, "Work made with AI is refused."],
  ["ai", "disclose", /\b(AI|artificial intelligence)\b[^.]{0,120}\b(disclos\w+|declar\w+|stat(e|ed|ing)|describ\w+|specif\w+|credit\w*|label\w*|indicat\w+)\b|\b(disclos\w+|declar\w+|stat(e|ed|ing)|describ\w+|specif\w+|label\w*|indicat\w+)\b[^.]{0,120}\b(AI|artificial intelligence)\b|AI[^。]{0,70}(明記|申告|記載|お知らせ)|AI[^.]{0,70}(기재|표기|명시|신고)/i, null, "AI is allowed only if you say how you used it."],
  ["ai", "limited", /\bAI\b[^.]{0,80}\b(only (as|for)|assist\w*|support\w*|substantial human|human (author|contribution|creativ)\w*)\b|AI[^。]{0,50}(補助|一部)|AI[^.]{0,50}(보조|일부)/i, null, "AI only as a helper. Work made mostly by AI may be refused."],
  ["ai", "allowed", /\b(AI|artificial intelligence)\b[^.]{0,80}\b(allowed|permitted|welcome\w*|accepted|may be used|encouraged|eligible|fine)\b|\b(may|can|allowed to|free to|welcome to) use[^.]{0,40}\bAI\b|\bany tools?\b[^.]{0,30}\bAI\b|AI[^。]{0,40}(可能(?!性)|可$|可。|使用可|歓迎)|AI[^.]{0,40}(허용|가능(?!성)|활용할 수)/i, /取り?消|無効|発覚|不可能|취소|무효|불가능/i, "AI tools are allowed."],
  // Rights
  ["rights", "kept", /\b(entrants?|authors?|artists?|creators?|participants?|winners?|you|designers?|contributors?)\b[^.]{0,40}\b(retain|keep|remain)s?\b[^.]{0,50}\b(copyright|rights|ownership|owners?)\b|\b(copyright|ownership|(all )?rights)\b[^.]{0,50}\b(remains?|stays?|retained)\b[^.]{0,30}\b(with|by|property)\b|著作権は[^。]{0,20}(応募者|作者|制作者|投稿者|本人)[^。]{0,12}(帰属|留保|保持)|저작권은?[^.]{0,20}(응모자|참가자|저작자|출품자|본인)[^.]{0,12}(귀속|있)/i, null, "You keep the copyright."],
  ["rights", "transfer_all", /\b(all|every|submitted) (entries|submissions|works?|designs?)\b[^.]{0,60}\b(become|becomes|shall be|will be|are)\b[^.]{0,30}\bproperty of\b|\bby (entering|submitting|participating)\b[^.]{0,90}\b(assign|transfer|cede|relinquish|waive)s?\b|(応募作品|提出作品|全作品)[^。]{0,30}(権利|著作権)[^。]{0,30}主催者[^。]{0,8}(帰属|譲渡)|(응모작|출품작|제출된?\s*작품)[^.]{0,30}(권리|저작권)[^.]{0,30}(주최|기관)[^.]{0,10}(귀속|양도)/i, null, "Every entrant gives up rights, even if they win nothing."],
  ["rights", "transfer_win", /\b(winn\w+|selected|prize|awarded|chosen)\b[^.]{0,90}\b(assign|transfer|cede|property of|belongs? to|vests? in|owned by)\b|\b(assign|transfer)s?\b[^.]{0,60}\b(copyright|rights)\b|(受賞|入賞|採用|最優秀)[^。]{0,40}(著作権|権利)[^。]{0,40}(帰属|譲渡)|(수상작|당선작|채택|입상)[^.]{0,40}(저작권|권리)[^.]{0,40}(귀속|양도)/i, /著作権は[^。]{0,20}(応募者|作者|制作者|投稿者|本人)[^。]{0,8}帰属|저작권은?[^.]{0,20}(응모자|참가자|저작자|출품자|본인)[^.]{0,8}귀속|\b(copyright|rights)\b[^.]{0,20}\bbelongs? to (the )?(author|artist|entrant|creator|you)/i, "Winners hand over their rights."],
  ["rights", "exclusive", /\bexclusive(ly)?\b[^.]{0,50}\b(licen[cs]e|rights?|publish)|独占(的に|的な)?[^。]{0,20}(許諾|利用|権)|독점(적)?[^.]{0,20}(이용|사용|허락|권)/i, /non-?exclusive|非独占|비독점/i, "The organiser gets exclusive use."],
  ["rights", "license", /\b(non-?exclusive|royalty-?free|perpetual|irrevocable|worldwide)\b[^.]{0,60}\b(licen[cs]e|right)|\bgrants?\b[^.]{0,60}\b(licen[cs]e|right to (use|publish|display|reproduce))|非独占|無償で(使用|利用)|비독점|무상으로\s*(사용|이용)/i, null, "The organiser may use your work; you still own it."],
  ["rights", "moral_waiver", /\bwaive\w*\b[^.]{0,40}\bmoral rights\b|著作者人格権[^。]{0,15}行使しない|저작인격권[^.]{0,15}행사하지/i, null, "You promise not to use your moral rights, such as being credited."],
  // Unpublished, simultaneous
  ["unpublished", "required", /\b(unpublished|not (been )?(previously )?published|never been published|previously unpublished|unreleased)\b|未発表|미발표/i, /need not be|does not (have|need) to be|published work is (also )?(fine|welcome|accepted)/i, "The work must be unpublished."],
  ["unpublished", "open", /\b(previously published|already published|published) (work|entries|pieces|projects?)[^.]{0,30}\b(welcome|accepted|allowed|eligible|fine)\b|既発表(作品)?(も|でも)?可|기발표작?(도)?\s*가능/i, null, "Published work is fine."],
  ["simultaneous", "banned", /\bno simultaneous\b|\bsimultaneous (submissions?|entries)\b[^.]{0,40}\bnot\b|\b(not|never)\b[^.]{0,60}\b(submitted|entered|under consideration)\b[^.]{0,40}\b(elsewhere|other|another)\b|二重(投稿|応募)[^。]{0,20}(禁止|不可|認め|ご遠慮|失格|お断り)|他の?[^。]{0,16}(賞|コンテスト|公募)[^。]{0,20}(応募していない|応募中|禁止|不可)|(중복|이중)\s*(응모|투고|출품)[^.]{0,14}(불가|금지|제외|취소)/i, null, "Do not enter the same work anywhere else until results are out."],
  ["simultaneous", "allowed", /\bsimultaneous (submissions?|entries)\b[^.]{0,40}\b(ok|okay|allowed|accepted|welcome|fine|permitted)\b/i, null, "You may enter the same work elsewhere."],
  // People
  ["age", "min", /\b(aged?|at least|over|minimum age( of)?|must be|be) (?:the age of )?(\d{2})(?: years)?(?: of age)?(?: or (?:over|older|above))?\b(?=[^.]{0,30}\b(or over|or older|or above|years|and over|and older|at the time|to enter)\b)|\b(\d{2})\s?(\+|years or older|or over|and over|or older|and older)|満?(\d{2})歳以上|만?\s?(\d{2})세\s?이상/i, null, "Minimum age."],
  ["age", "max", /\b(under|up to|younger than|not older than|maximum age( of)?)( the age of)? (\d{2})\b(?! ?(words|pages|minutes|seconds|entries|lines|mb|%))|\b(\d{2}) (or|and) (under|younger)\b|(\d{2})歳(以下|未満|まで)|(\d{2})세\s?(이하|미만|까지)/i, null, "Maximum age."],
  ["student", "required", /\b(open (only )?to|only|must be|for|enrolled|currently)\b[^.]{0,50}\b(students?|pupils)\b|(学生|大学生|高校生|在学)(?!以上)[^。]{0,14}(限る|限り|限定|対象|のみ|の方)|(대학생|재학생|학생)(?!\s*이상)[^.]{0,12}(한정|한함|대상|만)/i, /\b(non-?students|students and (professionals|everyone|non)|not only|regardless|as well as|students,? (professionals|and anyone))|学校名[^。]{0,12}学年/i, "Only students can enter."],
  ["residence", "open", /\b(open|welcome)\b[^.]{0,40}\b(world-?wide|international(ly)?|anyone(,)? anywhere|any(one| person)? (from|in) any (country|part)|all (countries|nationalities)|any nationality|everyone|global(ly)?)\b|\banyone,? (anywhere|in the world|from any)\b|\b(regardless of|any) nationality\b|国籍(・年齢|、年齢|や年齢)?[^。]{0,14}(不問|問いません|問わず)|海外[^。]{0,14}(応募可|からの応募も)|국적\s*(제한\s*없|무관|불문)|국내외\s*누구나/i, null, "Open to people in any country."],
  ["residence", "restricted", /\b(resid(e|ing|ents?)|living|live|citizens?|nationals|domiciled|based) (of|in)\b|日本(国内)?(に(在住|居住)|在住|居住|国内在住)|国内(に)?(在住|居住)|(국내|대한민국)\s*(에\s*)?(거주|국적)/i, /\bcountry (of|where) (they|you)|place of residence|state your|country of residence/i, "Only people living in named places can enter."],
  // Practical
  ["identity", "required", /\b(copy|scan|photo) of (your |a |the )?(valid )?(passport|identity card|ID card|ID|driver)|\b(passport|national ID|identity card) (copy|scan|number)|\bproof of identity\b|本人確認書類|身分証明書[^。]{0,10}(写し|コピー|提出)|(신분증|여권)\s*(사본|제출)/i, null, "You must hand over an ID document."],
  ["account", "required", /\b(create|register|sign up)\b[^.]{0,30}\b(account|profile|member)|会員登録[^。]{0,8}(が必要|必須|の上)|회원\s*가입\s*(후|필요|필수)/i, /no (account|registration)|without/i, "You need an account."],
  ["post", "required", /\b(by post|postal (mail|entries)|by mail to|hard cop(y|ies)|posted to)\b|郵送(のみ|で(ご)?応募|にて)|当日消印有効|우편\s*(접수|제출|발송)|우편으로/i, /(email|e-mail|online|web form|upload)[^.]{0,40}\bor\b|\bor\b[^.]{0,20}(email|online)|(WEB|メール|フォーム)[^。]{0,16}(または|もしくは|か)|or by post|不可|not accepted/i, "Paper entries by post."],
  ["vote", "used", /\b(public|online|popular|audience|community) (vote|voting)\b|\bmost (votes|likes|views)\b|一般投票|人気投票|いいね数|(온라인|국민|대중)\s*투표|좋아요\s*수/i, /no public vot/i, "Votes or likes decide part of the result."],
  ["attend", "required", /\b(must|required to|have to) (attend|be present|travel|appear)\b|(授賞式|表彰式)[^。]{0,16}(出席(できる|が必須|必須|していただ)|参加できる)|시상식[^.]{0,12}(참석\s*(필수|가능)|반드시)/i, null, "You must turn up in person."],
  ["prize", "stated", /\b(prize|award|win|winner|grand prize|cash|receives?)\b[^.]{0,90}([$€£¥₩]\s?\d|\b(USD|EUR|GBP|JPY|KRW|CHF|CAD|AUD)\s?\d|\d[\d,.]*\s?(dollars|euros?|pounds|yen|won|USD|EUR|GBP|JPY|KRW)\b)|[$€£¥₩]\s?\d[\d,.]*[^.]{0,60}\b(prize|award|winner|cash|first|second|third)|(賞金|大賞|最優秀賞|入選|佳作)[^。]{0,24}\d[\d,]*\s*万?円|(상금|대상|최우수상?|우수상)[^.]{0,24}\d[\d,]*\s*만?\s*원/i, /\bfee\b/i, "Prize amount is stated."],
  ["limit", "count", /\b(one|two|three|four|five|\d+) (entry|entries|submissions?|poems?|works?|designs?|images?)( only)?( are| is)?( allowed| accepted)? (per|for each|from each) (person|entrant|participant|author|artist)\b|\b(only|up to|maximum( of)?|no more than) (one|two|three|four|five|\d+) (entry|entries|submissions?|poems?|works?|designs?)\b|(1人|一人|お一人様?)\s*\d*\s*(1|2|3|4|5|一|二|三)?\s*(点|作品|編|件|通)(まで|限り)?|1인\s*(당\s*)?\d+\s*(작품|편|점|건)/i, null, "Number of entries is limited."],
];

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Time zone words, with a fixed offset in minutes or an IANA zone for ones with summer time. */
const ZONES = {
  UTC: 0, GMT: 0, BST: 60, CET: 60, CEST: 120, EST: -300, EDT: -240, CST: -360, CDT: -300, MST: -420, PST: -480, PDT: -420,
  JST: 540, KST: 540, IST: 330, AEST: 600, AEDT: 660, SGT: 480, AOE: -720,
  ET: "America/New_York", PT: "America/Los_Angeles", CT: "America/Chicago",
};
const ZONE_WORDS = [
  [/\banywhere on earth\b/i, "AOE"], [/\beastern( standard| daylight)? time\b/i, "ET"], [/\bpacific( standard| daylight)? time\b/i, "PT"],
  [/\bcentral european( summer)? time\b/i, "CET"], [/日本時間/, "JST"], [/한국\s?시간/, "KST"],
];

/** Finds clauses, reads dates and compares them with one entrant. */
export class CatchClause {
  /** The longest text accepted, in characters. */
  static MAX_CHARS = 60000;

  /**
   * Split rules into sentences, keeping each one's place in the text.
   *
   * :param text: The rules.
   * :return: A list of {text, start, end, line}.
   */
  static sentences(text) {
    const guarded = text.replace(/\b(a\.m|p\.m|U\.S|U\.K|e\.g|i\.e|No|St|Mr|Ms|Dr|approx|incl)\./gi, (m) => `${m.slice(0, -1)}\u0001`).replace(/(\d)\.(\d)/g, "$1\u0001$2");
    const list = [];
    const pattern = /[^\n。.!?！？]+(?:[.!?](?=\s|$|["”)])|[。！？]|\n|$|[.!?])/g;
    for (const match of guarded.matchAll(pattern)) {
      const raw = text.slice(match.index, match.index + match[0].length);
      const lead = raw.length - raw.trimStart().length;
      const clean = raw.trim();
      if (clean.length < 3) {
        continue;
      }
      const start = match.index + lead;
      list.push({ text: clean, start: start, end: start + clean.length, line: text.slice(0, start).split("\n").length });
    }
    return list;
  }

  /**
   * Find every clause the engine knows in a set of rules.
   *
   * :param text: The rules, as pasted.
   * :return: {ok, findings, notStated, deadline, stats} or {ok: false, reason}.
   */
  static analyse(text) {
    const source = String(text ?? "").replace(/\r\n?/g, "\n");
    if (source.trim().length < 40) {
      return { ok: false, reason: "Paste the contest's rules first: at least a few sentences." };
    }
    if (source.length > CatchClause.MAX_CHARS) {
      return { ok: false, reason: `That is ${source.length.toLocaleString("en")} characters. Paste at most ${CatchClause.MAX_CHARS.toLocaleString("en")}.` };
    }
    const sentences = CatchClause.sentences(source);
    const findings = [];
    for (const sentence of sentences) {
      const seen = new Set();
      for (const [topic, kind, pattern, unless, meaning] of RULES) {
        // One sentence can say several things about rights, but only one about other topics.
        const key = topic === "rights" || topic === "age" ? `${topic}.${kind}` : topic;
        if (seen.has(key) || (topic === "rights" && kind === "transfer_win" && seen.has("rights.transfer_all"))) {
          continue;
        }
        const match = sentence.text.match(pattern);
        if (!match || (unless && unless.test(sentence.text))) {
          continue;
        }
        seen.add(key);
        const finding = { id: `f${findings.length + 1}`, topic: topic, kind: kind, meaning: meaning, quote: sentence.text.slice(0, 400), line: sentence.line, start: sentence.start, end: sentence.end };
        if (topic === "age") {
          finding.years = Number(match.slice(1).find((part) => /^\d{2}$/.test(part ?? "")));
          finding.meaning = kind === "min" ? `You must be ${finding.years} or older.` : `There is an upper age limit of ${finding.years}.`;
        }
        findings.push(finding);
      }
    }
    const deadline = CatchClause.deadline(sentences);
    if (deadline) {
      findings.unshift({ id: "f0", topic: "deadline", kind: deadline.zone ? "zoned" : "no_zone", meaning: deadline.meaning, quote: deadline.quote, line: deadline.line, start: deadline.start, end: deadline.end });
    }
    const topics = new Set(findings.map((finding) => finding.topic));
    return {
      ok: true,
      findings: findings,
      notStated: EXPECTED.filter((topic) => !topics.has(topic)),
      deadline: deadline,
      stats: { characters: source.length, sentences: sentences.length },
    };
  }

  /**
   * Read the closing date: the last date in the sentences that talk about closing.
   *
   * :param sentences: From sentences().
   * :return: {date, time, zone, utc, quote, line, start, end, meaning} or null.
   */
  static deadline(sentences) {
    const closing = /\b(deadline|clos(es?|ing)|due|no later than|until|submi\w+ by|enter by|entries by|by (midnight|\d)|ends?|before)\b|締[め]?切|〆切|必着|消印|まで|마감|까지/i;
    const other = /\b(announc|notif|judg|result|ceremony|exhibit|opens?\b(?!.*clos))|発表|結果|授賞式|발표|시상/i;
    let best = null;
    for (const sentence of sentences) {
      const dates = CatchClause.dates(sentence.text);
      if (!dates.length || !closing.test(sentence.text)) {
        continue;
      }
      const strong = /\b(deadline|clos(es?|ing)|no later than)\b|締[め]?切|〆切|必着|마감/i.test(sentence.text);
      const score = (strong ? 2 : 1) - (other.test(sentence.text) && !strong ? 2 : 0);
      if (score > 0 && (!best || score > best.score)) {
        best = { score: score, sentence: sentence, date: dates[dates.length - 1] };
      }
    }
    if (!best) {
      return null;
    }
    const { sentence, date } = best;
    const time = CatchClause.time(sentence.text);
    const zone = CatchClause.zone(sentence.text);
    const day = `${date.y}-${String(date.m).padStart(2, "0")}-${String(date.d).padStart(2, "0")}`;
    const clock = time ?? { h: 23, min: 59 };
    const utc = zone === null ? null : new Date(Date.UTC(date.y, date.m - 1, date.d, clock.h, clock.min) - CatchClause.offset(zone, date) * 60000).toISOString();
    return {
      date: day,
      time: time ? `${String(time.h).padStart(2, "0")}:${String(time.min).padStart(2, "0")}` : null,
      zone: zone,
      utc: utc,
      quote: sentence.text.slice(0, 400), line: sentence.line, start: sentence.start, end: sentence.end,
      meaning: zone ? `Closes ${day}${time ? ` at ${String(time.h).padStart(2, "0")}:${String(time.min).padStart(2, "0")}` : ""} ${zone === "AOE" ? "anywhere on Earth" : zone}.` : `Closes ${day}, but no time zone is given. Aim for the day before.`,
    };
  }

  /** Every full date in a sentence, in reading order, as {y, m, d, at}. */
  static dates(text) {
    const found = [];
    const add = (y, m, d, at) => {
      if (m >= 1 && m <= 12 && d >= 1 && d <= 31) {
        found.push({ y: Number(y), m: Number(m), d: Number(d), at: at });
      }
    };
    const month = "(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?";
    for (const m of text.matchAll(new RegExp(`\\b(\\d{1,2})(?:st|nd|rd|th)?(?: of)? ${month},? (20\\d{2})`, "gi"))) {
      add(m[3], MONTHS.indexOf(m[2].toLowerCase()) + 1, m[1], m.index);
    }
    for (const m of text.matchAll(new RegExp(`\\b${month} (\\d{1,2})(?:st|nd|rd|th)?,? (20\\d{2})`, "gi"))) {
      add(m[3], MONTHS.indexOf(m[1].toLowerCase()) + 1, m[2], m.index);
    }
    for (const m of text.matchAll(/(20\d{2})[-/.](\d{1,2})[-/.](\d{1,2})/g)) {
      add(m[1], m[2], m[3], m.index);
    }
    for (const m of text.matchAll(/(20\d{2})\s*[年년]\s*(\d{1,2})\s*[月월]\s*(\d{1,2})\s*[日일]/g)) {
      add(m[1], m[2], m[3], m.index);
    }
    return found.sort((a, b) => a.at - b.at);
  }

  /** The clock time in a sentence as {h, min}, or null. Midnight means the end of the day. */
  static time(text) {
    const m = text.match(/\b(\d{1,2})(?:[:.](\d{2}))?\s?(a\.?m|p\.?m)\b/i);
    if (m) {
      return { h: (Number(m[1]) % 12) + (/^p/i.test(m[3]) ? 12 : 0), min: Number(m[2] ?? 0) };
    }
    const n = text.match(/\b([01]?\d|2[0-4])[:：]([0-5]\d)\b/);
    if (n) {
      return n[1] === "24" ? { h: 23, min: 59 } : { h: Number(n[1]), min: Number(n[2]) };
    }
    return /\bmidnight\b/i.test(text) ? { h: 23, min: 59 } : null;
  }

  /** The time zone word in a sentence, or null. */
  static zone(text) {
    for (const [pattern, zone] of ZONE_WORDS) {
      if (pattern.test(text)) {
        return zone;
      }
    }
    const m = text.match(/\b(UTC|GMT|BST|CEST|CET|EST|EDT|CST|CDT|MST|PST|PDT|JST|KST|IST|AEST|AEDT|SGT|AoE|ET|PT|CT)\b(?!\s?[+-]\d)/);
    return m ? m[1].toUpperCase() : null;
  }

  /** Minutes east of UTC for a zone on a date. */
  static offset(zone, date) {
    const value = ZONES[zone];
    if (typeof value === "number") {
      return value;
    }
    const noon = new Date(Date.UTC(date.y, date.m - 1, date.d, 12));
    const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: value, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" }).formatToParts(noon).map((part) => [part.type, part.value]));
    return (Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) - noon.getTime()) / 60000;
  }

  /**
   * Compare the clauses with one entrant.
   *
   * :param report: From analyse().
   * :param me: {age, country, student, usesAi, paysFees, published, enteredElsewhere, sharesId}.
   *   A missing value means the entrant did not say, so the clause becomes a check.
   * :param now: The current time in milliseconds.
   * :return: {verdict: "stop"|"check"|"clear", stops, checks, fine}, each a list of reasons.
   */
  static compare(report, me = {}, now = Date.now()) {
    const out = { stops: [], checks: [], fine: [] };
    const put = (level, finding, reason) => out[level].push({ topic: finding.topic, reason: reason, quote: finding.quote, line: finding.line, id: finding.id });
    const has = (topic, kind) => report.findings.some((finding) => finding.topic === topic && finding.kind === kind);
    for (const f of report.findings) {
      switch (`${f.topic}.${f.kind}`) {
        case "deadline.zoned":
          put(Date.parse(report.deadline.utc) < now ? "stops" : "fine", f, Date.parse(report.deadline.utc) < now ? "The deadline has passed." : f.meaning);
          break;
        case "deadline.no_zone":
          // Every zone on Earth is past a date 12 hours after it ends in UTC.
          put(Date.parse(`${report.deadline.date}T23:59:00Z`) + 43200000 < now ? "stops" : "checks", f, Date.parse(`${report.deadline.date}T23:59:00Z`) + 43200000 < now ? "The deadline has passed." : f.meaning);
          break;
        case "fee.charged":
          if (!has("fee", "free")) {
            put(me.paysFees === false ? "stops" : "checks", f, me.paysFees === false ? "It charges a fee, and you said you do not pay to enter." : "It charges a fee. Check how much, and if winners pay more later.");
          }
          break;
        case "age.min":
          put(me.age === undefined ? "checks" : me.age < f.years ? "stops" : "fine", f, f.meaning);
          break;
        case "age.max":
          put(me.age === undefined ? "checks" : me.age > f.years ? "stops" : me.age === f.years ? "checks" : "fine", f, me.age === f.years ? `${f.meaning} You are right at it: check if your age still counts.` : f.meaning);
          break;
        case "student.required":
          put(me.student === undefined ? "checks" : me.student ? "fine" : "stops", f, f.meaning);
          break;
        case "residence.restricted": {
          const named = me.country && f.quote.toLowerCase().includes(me.country.toLowerCase());
          put(named ? "fine" : "checks", f, named ? `It names ${me.country}. Read the sentence to be sure it lets you in.` : `It limits where entrants live${me.country ? `, and ${me.country} is not in that sentence` : ""}. Read it before you start.`);
          break;
        }
        case "ai.banned":
          put(me.usesAi === undefined ? "checks" : me.usesAi ? "stops" : "fine", f, f.meaning);
          break;
        case "ai.disclose":
          put(me.usesAi === false ? "fine" : "checks", f, f.meaning);
          break;
        case "ai.limited":
          put(me.usesAi === false ? "fine" : "checks", f, f.meaning);
          break;
        case "unpublished.required":
          put(me.published === undefined ? "checks" : me.published ? "stops" : "fine", f, f.meaning);
          break;
        case "simultaneous.banned":
          put(me.enteredElsewhere === undefined ? "checks" : me.enteredElsewhere ? "stops" : "fine", f, f.meaning);
          break;
        case "identity.required":
          put(me.sharesId === false ? "stops" : "checks", f, f.meaning);
          break;
        case "rights.transfer_all": case "rights.transfer_win": case "rights.exclusive": case "rights.moral_waiver":
        case "account.required": case "post.required": case "vote.used": case "attend.required": case "limit.count":
          put("checks", f, f.meaning);
          break;
        default:
          put("fine", f, f.meaning);
      }
    }
    // What costs the most comes first: rights, then money, then everything else in text order.
    const weight = { rights: 0, fee: 1, identity: 2, ai: 3, residence: 4 };
    out.checks.sort((a, b) => (weight[a.topic] ?? 9) - (weight[b.topic] ?? 9));
    return { verdict: out.stops.length ? "stop" : out.checks.length || report.notStated.length ? "check" : "clear", ...out };
  }

  /**
   * Write the questions to send the organiser about what the rules leave out.
   *
   * :param report: From analyse().
   * :param topics: Topics to ask about. The default is everything not stated.
   * :return: The message as plain text, or "" when there is nothing to ask.
   */
  static questions(report, topics = report.notStated) {
    const asks = topics.map((topic) => TOPICS[topic]?.ask).filter(Boolean);
    if (!asks.length) {
      return "";
    }
    return `Hello,\n\nI would like to enter your contest. I read the rules and could not find ${asks.length === 1 ? "one thing" : "these points"}:\n\n${asks.map((ask, i) => `${i + 1}. ${ask}`).join("\n")}\n\nThank you.`;
  }
}
