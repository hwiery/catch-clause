// The page: a rules box, an entrant profile and a report. The page's own buttons and the
// assistant's actions call the same methods on App.page.
import { CatchClause, TOPICS } from "./rules.js";
import { SAMPLES } from "./samples.js";

/** Profile fields: how the page's form and the assistant name them. */
const YES_NO = ["student", "usesAi", "paysFees", "published", "enteredElsewhere", "sharesId"];

/** Holds the pasted rules, the entrant's answers and the report, and draws them. */
export class ContestPage {
  constructor() {
    this.text = "";
    this.source = null;
    this.me = {};
    this.report = null;
    this.version = 0;
  }

  /** Connect the page's own controls. */
  start() {
    ContestPage.el("rules-form").addEventListener("submit", (event) => {
      event.preventDefault();
      this.say(this.checkRules(ContestPage.el("rules-text").value));
    });
    ContestPage.el("clear").addEventListener("click", () => this.clear());
    ContestPage.el("profile").addEventListener("change", () => this.say(this.setProfile(this.readForm(), true)));
    for (const sample of SAMPLES) {
      ContestPage.el(`sample-${sample.id}`).addEventListener("click", () => this.say(this.loadExample(sample.id)));
    }
    this.draw();
  }

  /** Find an element by id. */
  static el(id) {
    return document.getElementById(id);
  }

  /** Show a refusal next to the form, or clear the last one. */
  say(result) {
    ContestPage.el("problem").textContent = result.ok ? "" : result.reason;
  }

  /**
   * The page's whole state as plain data, for the assistant.
   *
   * :return: The version, examples, profile, report and verdict. The pasted text is left
   *   out: each finding already carries its own sentence.
   */
  getState() {
    const state = {
      version: this.version,
      examples: SAMPLES.map(({ id, name }) => ({ id, name })),
      entrant: { ...this.me },
      rulesChecked: this.report !== null,
      limits: "Patterns in English, Japanese and Korean rules. It can miss a clause. Not legal advice.",
      links: { "Deadline Desk (open contests)": "https://deadline-desk-agent.pages.dev/" },
    };
    if (this.report) {
      const fit = CatchClause.compare(this.report, this.me);
      state.source = this.source;
      state.deadline = this.report.deadline ? { date: this.report.deadline.date, time: this.report.deadline.time, zone: this.report.deadline.zone, utc: this.report.deadline.utc } : null;
      state.verdict = fit.verdict;
      state.stops = fit.stops;
      state.checks = fit.checks;
      state.fine = fit.fine;
      state.notStated = this.report.notStated.map((topic) => ({ topic: topic, label: TOPICS[topic].label }));
    }
    return state;
  }

  /**
   * Check a set of rules and show the report.
   *
   * :param text: The rules.
   * :param source: What to call them. The default is "Your rules".
   * :return: {ok: true, ...state} or {ok: false, reason}, which changes nothing.
   */
  checkRules(text, source = "Your rules") {
    const report = CatchClause.analyse(text);
    if (!report.ok) {
      return report;
    }
    this.text = String(text).replace(/\r\n?/g, "\n");
    this.source = source;
    this.report = report;
    this.version += 1;
    ContestPage.el("rules-text").value = this.text;
    this.draw();
    return { ok: true, ...this.getState() };
  }

  /**
   * The rules on the page, numbered by line, for a second reading.
   *
   * :return: {ok: true, source, lines, found} or {ok: false, reason}.
   */
  getRulesText() {
    if (!this.report) {
      return { ok: false, reason: "There are no checked rules on the page." };
    }
    return {
      ok: true,
      source: this.source,
      lines: this.text.split("\n").map((line, i) => `${i + 1}: ${line}`),
      found: this.report.findings.map((finding) => ({ topic: finding.topic, line: finding.line })),
    };
  }

  /** Load one of the invented examples and check it. */
  loadExample(id) {
    const sample = SAMPLES.find((entry) => entry.id === id);
    return sample ? this.checkRules(sample.text, sample.name) : { ok: false, reason: `There is no example called ${id}.` };
  }

  /**
   * Set some of the entrant's answers.
   *
   * :param answers: Any of age, country and the yes or no fields. null clears one.
   * :param replace: True when the answers are the whole form.
   * :return: {ok: true, ...state} or {ok: false, reason}, which changes nothing.
   */
  setProfile(answers, replace = false) {
    const next = replace ? {} : { ...this.me };
    for (const [key, value] of Object.entries(answers)) {
      if (value === null || value === "") {
        delete next[key];
      } else if (key === "age") {
        if (!Number.isInteger(value) || value < 5 || value > 120) {
          return { ok: false, reason: "Give an age between 5 and 120." };
        }
        next.age = value;
      } else if (key === "country") {
        next.country = String(value).trim().slice(0, 60);
      } else if (YES_NO.includes(key) && typeof value === "boolean") {
        next[key] = value;
      } else {
        return { ok: false, reason: `"${key}" is not something this page asks about.` };
      }
    }
    this.me = next;
    this.version += 1;
    this.draw();
    return { ok: true, ...this.getState() };
  }

  /** Read the page's own form as profile answers. */
  readForm() {
    const answers = { country: ContestPage.el("me-country").value };
    const age = ContestPage.el("me-age").value;
    answers.age = age === "" ? null : Number(age);
    for (const key of YES_NO) {
      const value = ContestPage.el(`me-${key}`).value;
      answers[key] = value === "" ? null : value === "yes";
    }
    return answers;
  }

  /**
   * Write the questions to send the organiser. Nothing is sent.
   *
   * :return: {ok: true, message} or {ok: false, reason}.
   */
  organiserQuestions() {
    if (!this.report) {
      return { ok: false, reason: "Check some rules first." };
    }
    const message = CatchClause.questions(this.report);
    return message ? { ok: true, message: message, sent: false } : { ok: false, reason: "The rules mention every topic this page looks for, so there is nothing to ask." };
  }

  /** Remove the rules and the report. The entrant's answers stay. */
  clear() {
    this.text = "";
    this.source = null;
    this.report = null;
    this.version += 1;
    ContestPage.el("rules-text").value = "";
    ContestPage.el("problem").textContent = "";
    this.draw();
    return { ok: true, ...this.getState() };
  }

  /** Draw the form's values and the report. */
  draw() {
    ContestPage.el("me-age").value = this.me.age ?? "";
    ContestPage.el("me-country").value = this.me.country ?? "";
    for (const key of YES_NO) {
      ContestPage.el(`me-${key}`).value = this.me[key] === undefined ? "" : this.me[key] ? "yes" : "no";
    }
    const box = ContestPage.el("report");
    box.hidden = !this.report;
    if (!this.report) {
      return;
    }
    const fit = CatchClause.compare(this.report, this.me);
    const words = { stop: "Don't start yet", check: "Read these first", clear: "Nothing in the way" }[fit.verdict];
    const stamp = ContestPage.el("verdict");
    stamp.textContent = words;
    stamp.className = `verdict ${fit.verdict}`;
    ContestPage.el("report-name").textContent = this.source;
    const deadline = this.report.deadline;
    ContestPage.el("closing").textContent = !deadline ? "No closing date found." : deadline.utc ? `${deadline.meaning} On your clock: ${new Date(deadline.utc).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}.` : deadline.meaning;
    this.list("stops", fit.stops);
    this.list("checks", fit.checks);
    this.list("fine", fit.fine);
    const silent = ContestPage.el("silent");
    silent.replaceChildren(...this.report.notStated.map((topic) => ContestPage.make("li", TOPICS[topic].label)));
    ContestPage.el("silent-group").hidden = !this.report.notStated.length;
    ContestPage.el("questions").textContent = CatchClause.questions(this.report);
  }

  /** Draw one group of reasons, each with the sentence it rests on. */
  list(id, reasons) {
    ContestPage.el(`${id}-group`).hidden = !reasons.length;
    ContestPage.el(id).replaceChildren(...reasons.map((entry) => {
      const item = ContestPage.make("li");
      const head = ContestPage.make("p");
      head.append(ContestPage.make("strong", TOPICS[entry.topic].label), ContestPage.make("span", ` ${entry.reason}`));
      const quote = ContestPage.make("blockquote", entry.quote);
      quote.append(ContestPage.make("cite", `line ${entry.line}`));
      item.append(head, quote);
      return item;
    }));
  }

  /** Create an element with text. */
  static make(tag, text = "") {
    const node = document.createElement(tag);
    node.textContent = text;
    return node;
  }
}

/** The page object that site-actions.js and site.js use. */
export class App {
  static page = new ContestPage();
}

App.page.start();
