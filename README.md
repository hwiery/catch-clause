# Catch Clause

**What does this contest take from you?** Paste a contest's rules and see the fees, the rights you hand over, whether you can enter at all, and what the organiser forgot to say. Every point quotes the sentence it rests on.

Live: https://hwiery.github.io/catch-clause/

It follows the [Worldwide Agentic Web MVP spec](https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md): static files only, and the visitor brings their own model and key.

## How it works

- `rules.js` is a pattern engine for English, Japanese and Korean rules. It runs in the browser, keeps the exact sentence and line of each clause, converts the deadline to UTC, and lists the topics the rules never mention. It never fills a gap with a guess.
- `script.js` is the page. Its buttons and the assistant call the same methods.
- `catch_clause.hocon` is the agent network, with two agents:
  - `catch_clause_assistant` talks to the visitor and uses the page's actions.
  - `second_reader` alone reads the full text, to look for clauses the patterns missed.
- `agent-manifest.json` publishes the network.

## Linked sites

- **It calls** [Deadline Desk](https://deadline-desk-agent.pages.dev/) (`https://deadline-desk-agent.pages.dev/deadline_desk`) to ask which contests are open. A consent card shows the request first. "Always allow" skips the card for that host until the page is reloaded. The partner's network runs in the visitor's browser on the visitor's key. The assistant is told never to put names, emails or phone numbers in a request, but the runtime does not filter it, so read the card.
- **Any site can call it** at `https://hwiery.github.io/catch-clause/catch_clause`. The bridge shares one read, `check_contest_rules`: rules text in, clauses out, nothing kept.

## Run and test

```shell
node --test "tests/*.test.mjs"
python3 -m http.server 8080   # then open http://localhost:8080/
```

## Limits

- Patterns miss wording they do not know. The page says so, and it is not legal advice.
- The checker itself sends nothing anywhere. The assistant sends messages and the report to the LLM provider the visitor chose.
- The assistant cannot open links, submit entries or send messages.

## Credits

`runtime/` and `bridge/action-bridge.html` come unchanged from [cognizant-ai-labs/agentic-web](https://github.com/cognizant-ai-labs/agentic-web) (see `runtime/LICENSE.txt`). The three example contests are invented.
