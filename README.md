# FizzBuzz API Tests

Automated API tests for a FizzBuzz REST endpoint, written with [Playwright Test](https://playwright.dev/docs/api-testing) and TypeScript.

The suite checks the business rules and the input validation of `POST /api/fizzbuzz`. By default it runs against a small mock server included in the repo, so you can run it without the real API. To test a real deployment, set one environment variable.

![All FizzBuzz API tests passing in the VS Code Playwright Test Explorer](docs/images/passing-tests.png)

---

## The API under test

**Request**

```http
POST /api/fizzbuzz
Content-Type: application/json

{ "numbers": [3, 5, 7, 15] }
```

**Response** `200 OK`

```json
{ "results": ["Fizz", "Buzz", 7, "FizzBuzz"] }
```

**Rules**

| Input                          | Output                 |
| ------------------------------ | ---------------------- |
| Divisible by 3 and 5           | `"FizzBuzz"`           |
| Divisible by 3 only            | `"Fizz"`               |
| Divisible by 5 only            | `"Buzz"`               |
| Anything else                  | The number itself (as a number, not a string) |

`numbers` must be a **non-empty array of positive integers**. Any other input, including malformed JSON, must be rejected with a `4xx` status.

---

## Project structure

```
fizzbuzz-api-tests/
├── tests/
│   └── fizzbuzz.spec.ts     # The FizzBuzz API test suite
├── mock-server.cjs          # Local mock of the FizzBuzz API (Node http, no dependencies)
├── playwright.config.ts     # Base URL, reporters, auto-start of the mock server
├── docs/images/             # Screenshots used in this README
└── package.json             # Dependencies and npm scripts (test, report)
```

---

## How it works

### 1. Playwright config ([playwright.config.ts](playwright.config.ts))

- Reads the optional `FIZZBUZZ_BASE_URL` environment variable.
- **If it is not set**, Playwright starts `node mock-server.cjs` before the tests (`webServer`) and points `baseURL` at `http://localhost:5000`. If a server is already listening on port 5000 it is reused, except on CI.
- **If it is set**, no mock server starts and the tests call that URL.
- Every request sends `Accept: application/json`.
- Reporters: `list` in the terminal and an HTML report in `playwright-report/`.

### 2. Mock server ([mock-server.cjs](mock-server.cjs))

`mock-server.cjs` is a small stand-in for the FizzBuzz API, so the tests can run out of the box. When you set `FIZZBUZZ_BASE_URL`, the same tests run against the real service instead.

**Why it is needed**

The tests need a running API to call, and the real service is not always available.

- **The tests run anywhere.** After cloning the repo, `npm install` and `npm test` are enough. You do not need to deploy or configure the real API.
- **It checks the tests themselves.** The mock follows the spec, so a passing run shows the assertions are correct. If the same tests later fail against the real API, the problem is in the API, not in the tests.
- **You never start it by hand.** Playwright starts it before the tests and stops it afterwards (see `webServer` in [playwright.config.ts](playwright.config.ts)).

It is a stand-in for local runs, not the system under test.

**What it does**

A plain Node `http` server on port 5000, with no dependencies:

- `POST /api/fizzbuzz` maps each number to `Fizz`, `Buzz`, `FizzBuzz` or the number itself, and returns `200 { "results": [...] }`.
- Invalid JSON returns `400 { "error": "Malformed JSON" }`.
- A `numbers` value that is not a non-empty array of positive integers returns `400`.
- Any other URL or HTTP method returns `404`.

### 3. Test suite ([tests/fizzbuzz.spec.ts](tests/fizzbuzz.spec.ts))

The tests use Playwright's built-in `request` fixture, so they make HTTP calls only and do not open a browser.

Two helpers keep the tests short:

- `postNumbers(request, body)` sends the body to the endpoint.
- `expectResults(response, expected)` checks for status `200`, a JSON `Content-Type`, and that `results` **deeply equals** the expected array. `toEqual` checks order, length and type, so `7` and `"7"` are not treated as the same.

**Business rules** (`POST /api/fizzbuzz - business rules`)

| Test | What it checks |
| --- | --- |
| example from spec | `[3, 5, 7, 15]` → `["Fizz", "Buzz", 7, "FizzBuzz"]` |
| `1 -> 1`, `7 -> 7` | Numbers not divisible by 3 or 5 come back unchanged |
| `3`, `9` → `Fizz` | Divisible by 3 only |
| `5`, `10` → `Buzz` | Divisible by 5 only |
| `15`, `30` → `FizzBuzz` | Divisible by both |
| `999999990 -> FizzBuzz` | Large numbers |
| results keep the input order | `[15, 7, 5, 3]` comes back in the same order |
| duplicate numbers are each evaluated | `[3, 3, 5, 1, 1]` returns five results |

The single-number cases are data-driven: one table of `[input, expected]` pairs creates one test per row.

**Validation** (`POST /api/fizzbuzz - validation`)

Each of these must be rejected with a status in the `400–499` range:

- empty list `[]`
- zero `[0]`
- negative number `[-3]`
- decimal number `[2.5]`
- string value `["abc"]`
- `numbers: null`
- missing `numbers` field (`{ "values": [3] }`)
- malformed JSON (`{ "numbers": [3, 5`)

The tests accept any `4xx` rather than exactly `400`, because the spec only says invalid input is rejected and does not name a status code.

---

## Setup

### Prerequisites

- [Node.js](https://nodejs.org/) 18 or newer (includes `npm`)
- Optional: VS Code with the [Playwright Test for VS Code](https://marketplace.visualstudio.com/items?itemName=ms-playwright.playwright) extension, to run tests from the Test Explorer as in the screenshot above

### Install

```bash
git clone <this-repo-url>
cd fizzbuzz-api-tests
npm install
```

The tests make HTTP calls only, so you do not need to install Playwright browsers.

---

## Running the tests

### Against the built-in mock server (default)

```bash
npm test
```

Playwright starts the mock server, runs the tests and stops it again.

### Against a real FizzBuzz API

Set `FIZZBUZZ_BASE_URL` to the API root, without `/api/fizzbuzz`:

```bash
# macOS / Linux / Git Bash
FIZZBUZZ_BASE_URL=https://my-fizzbuzz.example.com npm test
```

```powershell
# Windows PowerShell
$env:FIZZBUZZ_BASE_URL = "https://my-fizzbuzz.example.com"
npm test
```

### Useful options

```bash
npm test -- -g "validation"     # run only tests whose title matches
npm test -- --reporter=line     # compact output
npm run report                  # open the HTML report
```

### From VS Code

1. Install the **Playwright Test for VS Code** extension.
2. Open the **Testing** panel (flask icon).
3. Expand `tests > fizzbuzz.spec.ts` and click ▶ next to a group or a single test.

The extension uses the same `playwright.config.ts`, so the mock server starts automatically.

---

## Reports and artifacts

| Folder | Contents |
| --- | --- |
| `playwright-report/` | HTML report from the last run (`npm run report`) |
| `test-results/` | Per-test output and failure details |

Both folders are in `.gitignore`.

---

## Troubleshooting

- **`Error: http://localhost:5000 is already used`** – Another process is using port 5000. Stop it, or point `FIZZBUZZ_BASE_URL` at that server if it is the FizzBuzz API. On macOS, the AirPlay Receiver uses port 5000 by default.
- **Tests hit the wrong server** – Check whether `FIZZBUZZ_BASE_URL` is still set in your shell (`echo $FIZZBUZZ_BASE_URL`, or `$env:FIZZBUZZ_BASE_URL` in PowerShell).
