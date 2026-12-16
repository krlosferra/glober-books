# GloberBooks

A personal reading-list tracker (REST API and a lightweight web frontend) built with Spec-Driven Development: the specification drives the code, and every phase is reviewed before the next one starts.

## Start here
- `docs/sdd/README.md`: map of the project documents, who owns each, and how to find things.
- `docs/sdd/status.md`: live board (what is done, in progress and blocked).
- `docs/sdd/constitution.md`: the rules every change follows (stack, pinned versions, commands, security).
- `CLAUDE.md`: instructions for the automated agents that work in this repository.

## First steps in a new clone
1. `git config core.hooksPath .githooks` (enables the commit and push guards).
2. Configure your own identity: `git config user.name` and `git config user.email`.
3. Read `docs/sdd/git-workflow.md` before your first commit.


## Prerequisites
- JDK 21, 21.0.12 or a later 21.0.x patch (any OpenJDK-based distribution), with `JAVA_HOME` or `java` on the `PATH`.
- Node 24.22.2 (see `.nvmrc`), used only for the tests.
- Nothing else: Maven comes from the wrapper in `backend/`, and the frontend has no build step.

## Build
```
cd backend && ./mvnw verify
```
This runs the tests and builds `backend/target/globerbooks.jar`.

## Run
The database lives in `backend/data/`. The application creates that directory (mode 0700) and the database file (mode 0600) on the first start; nothing needs to be created by hand. It refuses to start, with a fixed reason and without changing any existing file, when the directory or the file is a symbolic link, belongs to another user, is accessible to group or others, or is linked twice. An existing database file is validated before anything writes to it: a file that is not a database of this application (damaged, write-ahead logging, other tables, views, triggers, invalid books, more than 5,000 books) stops the start with a fixed reason and is left unchanged (the one exception is SQLite's own rollback of an unfinished transaction left in a journal file by a killed instance, which is applied first and judged before the file is accepted). To use another location, pass its real path (`--spring.datasource.url=jdbc:sqlite:<real path>/library.db`): a path that goes through a symbolic link is refused on purpose.

Start the application in one of two ways (the memory bound of 512 MB was measured with 5,000 books of maximum size: peak heap 205 to 229 MB under 50 concurrent adds with 50 concurrent lists and eight slow readers):
```
cd backend && ./mvnw spring-boot:run -Dspring-boot.run.jvmArguments=-Xmx512m
```
or, after the build, the jar (`backend/target/globerbooks.jar`):
```
cd backend && java -Xmx512m -jar target/globerbooks.jar
```
Run both from `backend/`: the database path `./data/globerbooks.db` is relative to the working directory, so from any other directory the database is created in that directory instead.
Open the page at `http://127.0.0.1:8080/`. The application listens on the loopback address only. Stop it with `Ctrl+C`.

The database file is locked exclusively while the application runs: no other tool (no `sqlite3`, no viewer) can open it. Stop the application first.

`v0.1` and `v0.2` are checkpoints for trying the project, **not for real data**. Their database (`backend/data/globerbooks.db`) is deleted before Increment 1.

## Tests
Logic tests of the frontend (from the repository root; the quoted glob is required, no install needed):
```
node --test "frontend/**/*.test.js"
```
End-to-end tests (Playwright). One-time setup, then the smoke run:
```
cd e2e && npm ci --ignore-scripts
npx playwright install chromium
npx playwright test --grep @smoke
```
Notes for the end-to-end tests:
- Use Node 24.22.2 (`.nvmrc`). `e2e/.npmrc` sets `engine-strict`, so `npm ci` stops with `EBADENGINE` on any other Node version; this is by design.
- The suite needs the built jar `backend/target/globerbooks.jar`, with JDK 21 first on the `PATH` when you build it. `./mvnw verify` builds it after the backend tests; `./mvnw package -DskipTests` (about one minute) is enough for the end-to-end tests.
- Playwright starts the application itself on `127.0.0.1:18080` with a temporary database in a fresh directory, so port 18080 must be free (the run stops at once if it is busy); it does not touch `backend/data/` and never uses port 8080.
- Two Chromium projects: `desktop` (the default) and `mobile` (360 by 740 pixels, only the tests tagged `@mobile`). The smoke run is 6 tests.
- The full suite is `npx playwright test` (210 tests by default: 199 in `desktop` and 11 in `mobile`; the 1,000-entry measurement is included, while the 5,000-entry measurement (`@slow`) and the hostile-environment check (`@isolation`) run only on request). The last timed full run, 205 tests with the 5,000-entry measurement, took about 21 minutes on a development workstation (Task 48), most of it in `us-010-library-states.spec.ts` and `measurements.spec.ts`; the 210-test default list has not been timed. The report of a run is `npx playwright show-report`.
- The hostile-environment check is run only on request:
```
npx playwright test --grep @isolation
```
- The accessibility scan (`@axe-core/playwright` 4.14.0) and every other check run inside this suite; there is no separate command. Story-to-test mapping: `docs/sdd/frontend-testing.md` section 8.
