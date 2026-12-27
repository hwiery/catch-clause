// The read this site shares with every other agent site, through its action bridge. It runs
// in a hidden frame on this origin, with no page: text in, clauses out, nothing kept.
import { CatchClause, TOPICS } from "../rules.js";

/** Shares the rules check with partner sites. */
class BridgeActions {
  static registerActions(actions) {
    actions.register({
      name: "check_contest_rules",
      description: "Check the text of any contest's rules. Returns the deadline with its time zone, and every clause found on fees, AI use, rights, age, residence, unpublished work, entering elsewhere, ID documents and more, each with the exact sentence, plus the topics the rules never mention. Works on English, Japanese and Korean text. Keeps nothing.",
      effect: "read",
      availability: "bridge",
      // A calculator over the caller's own text, so any site may call it.
      callerOrigins: ["*"],
      inputSchema: {
        type: "object", additionalProperties: false, required: ["text"],
        properties: { text: { type: "string", minLength: 1, maxLength: CatchClause.MAX_CHARS, description: "The rules, word for word." } },
      },
      execute: BridgeActions.check,
    });
  }

  /** Run the page's own engine on the caller's text. */
  static check(args) {
    const report = CatchClause.analyse(args.text);
    if (!report.ok) {
      return report;
    }
    return {
      ok: true,
      deadline: report.deadline ? { date: report.deadline.date, time: report.deadline.time, zone: report.deadline.zone, utc: report.deadline.utc } : null,
      findings: report.findings.map(({ topic, kind, meaning, quote, line }) => ({ topic, kind, meaning, quote, line })),
      notStated: report.notStated.map((topic) => TOPICS[topic].label),
      questionsForOrganiser: CatchClause.questions(report),
      limits: "Pattern matching. It can miss a clause. Not legal advice.",
      page: new URL("../", import.meta.url).href,
    };
  }
}

// The bridge calls the module's registerActions export.
export const registerActions = BridgeActions.registerActions;
