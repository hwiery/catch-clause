// Registers this page's operations with the agent runtime. The rules live in rules.js and
// script.js; this file only wraps them.
import { App } from "./script.js";
import { CatchClause } from "./rules.js";
import { SAMPLES } from "./samples.js";

const YES_NO = {
  student: "True if the entrant is a student.",
  usesAi: "True if they use generative AI in the work.",
  paysFees: "False if they do not want to pay to enter.",
  published: "True if the work is already published anywhere, a personal site included.",
  enteredElsewhere: "True if the work is waiting on another contest.",
  sharesId: "False if they will not hand over an ID document.",
};

/** Describes the page's operations as actions the agents can call. */
class SiteActions {
  static registerActions(actions) {
    actions.register({
      name: "get_report",
      description: "Read this page: the entrant's answers, the invented examples and, when rules were checked, the verdict, stops, checks, fine points and topics not stated, each with the exact sentence and line. Changes nothing. Call it before answering about the rules or the report, and again in each turn that needs it: the visitor can also use the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getState(),
    });
    actions.register({
      name: "check_rules",
      description: "Check contest rules the visitor pasted in the chat, and show the report on the page. Copy their text exactly: never shorten, translate or write rules yourself. Replaces the rules on the page. Returns the report, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["text"],
        properties: { text: { type: "string", minLength: 1, maxLength: CatchClause.MAX_CHARS, description: "The rules, word for word." } },
      },
      execute: (args) => App.page.checkRules(args.text),
    });
    actions.register({
      name: "load_example",
      description: "Load one of the page's three invented contests and check it. Call it when the visitor wants to see how this works. Replaces the rules on the page.",
      effect: "write",
      inputSchema: {
        type: "object", additionalProperties: false, required: ["id"],
        properties: { id: { type: "string", enum: SAMPLES.map((sample) => sample.id), description: "poster (rights trap), story (fee and AI ban) or manga (Japanese)." } },
      },
      execute: (args) => App.page.loadExample(args.id),
    });
    actions.register({
      name: "set_entrant",
      description: "Fill in what the visitor said about themselves or their work, so the report fits them. Send only what they told you. Keeps the other answers. Returns the new report, or ok false with a reason.",
      effect: "write",
      inputSchema: {
        type: "object", additionalProperties: false,
        properties: {
          age: { type: "integer", minimum: 5, maximum: 120, description: "Age in years." },
          country: { type: "string", minLength: 1, maxLength: 60, description: "Country they live in, in English." },
          ...Object.fromEntries(Object.entries(YES_NO).map(([key, description]) => [key, { type: "boolean", description: description }])),
        },
      },
      execute: (args) => App.page.setProfile(args),
    });
    actions.register({
      name: "get_rules_text",
      description: "Read the full text of the rules on the page, with line numbers, and the topics the pattern checker already found. Changes nothing. For looking for clauses the checker missed.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.getRulesText(),
    });
    actions.register({
      name: "organiser_questions",
      description: "Write a polite message that asks the organiser about every topic the rules leave out. Changes nothing and sends nothing: the visitor copies it. Returns the message, or ok false with a reason.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: () => App.page.organiserQuestions(),
    });
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
