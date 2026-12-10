# Hello Hono Validation

## Required Checks

1. Run `npm run dev` and confirm the application starts and listens for local requests. The default port is 3000. Set `PORT` to another available port if needed.
2. Request `GET /` from the running server and confirm HTTP status 200 and a `text/html` response.
3. Open `/` in a browser. Confirm the tab title is `AgentClinic` and the page displays exactly one heading with the text `AgentClinic is open for business`, without a trailing period. Check that the HTML declares English as the document language.
4. Confirm TypeScript compilation completes without diagnostics.
5. Confirm `npm run build` exits successfully and emits the compiled JavaScript. The same build run can satisfy checks 4 and 5.
6. Confirm startup and the HTTP request produce no unexpected errors in the server output.
7. Confirm the home page contains header, main, and footer landmarks and links `/style.css` in the document head. Request the stylesheet and confirm HTTP 200 and a `text/css` content type.
8. Confirm `src/layout.tsx` imports `Header`, `Main`, and `Footer` from their own files (`src/header.tsx`, `src/main.tsx`, and `src/footer.tsx`).
9. In a browser, check the home page at 320 × 568, 768 × 1024, and 1440 × 900 CSS pixels. Confirm the heading wraps as needed, the header link and footer remain reachable, and there is no page-wide horizontal scrolling. Allow vertical scrolling when the content exceeds the viewport height.

## Automated Check

Run `npm test` to build the project and check both responses with Vitest. Verify the page status, HTML content type, document language, title, exact `<h1>` text, and layout landmarks. Verify that the linked stylesheet is served as CSS.

## Merge Criteria

All required checks and the automated check pass. Record the commands and results in the pull request.
