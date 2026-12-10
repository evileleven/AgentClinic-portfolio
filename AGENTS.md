# Repository Guidelines

## Project Structure & Module Organization

AgentClinic is a TypeScript project. `src/index.ts` starts the Hono server. Put new application modules under `src/` and keep their filenames descriptive. The Vitest suite lives in `test/`, and static assets live in `static/`. `tsconfig.json` controls compilation, and `package.json` declares scripts and dependencies. `README.md` records stakeholder goals, and `prompts.md` contains the course prompts.

## Build, Test, and Development Commands

Run these commands from the repository root:

- `npm ci` installs the dependencies pinned in `package-lock.json`.
- `npm run build` compiles TypeScript from `src/` to CommonJS JavaScript in `dist/`, targeting ES2016.
- `node dist/index.js` runs the compiled entry point after a successful build.
- `npx tsc --noEmit` checks TypeScript without generating build output.

Edit the TypeScript sources directly and regenerate `dist/` with the build command.

## Coding Style & Naming Conventions

Use two-space indentation for new code, matching the project configuration files. Follow the entry point's single quotes and semicolon-free style. Use `camelCase` for variables and functions and `PascalCase` for types and classes. Keep imports consistent with the exact filename casing. TypeScript strict mode is enabled, and the project has no configured formatter or linter.

## Testing Guidelines

Run `npm test` to build the project and run the Vitest suite. Before submitting a code change, also exercise the behavior you changed. Record the commands and expected results in the pull request so reviewers can reproduce the check.

## Commit & Pull Request Guidelines

Git history is unavailable in this checkout. Use short, imperative commit subjects such as `Add appointment validation`. In the pull request, explain the change and its purpose, list the checks you ran, and link a related issue when one exists. Include screenshots for visible UI changes.
