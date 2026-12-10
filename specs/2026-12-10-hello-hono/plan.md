# Hello Hono Plan

1. **Configure development and build commands**
   - Add Hono, its Node.js server adapter, and `tsx`.
   - Add the `dev` script and retain the existing `build` script in `package.json`.

2. **Implement the home route**
   - Start the Hono app from the TypeScript entry point.
   - Add `GET /` to serve the home page with HTTP 200.

3. **Build the minimal AgentClinic home page**
   - Render an English HTML document on the server with the title and single heading specified in `requirements.md`.

4. **Compose the layout and load the stylesheet**
   - Define and export `Header`, `Main`, and `Footer` from `src/header.tsx`, `src/main.tsx`, and `src/footer.tsx`, respectively. Import them into `src/layout.tsx` and pass the home page heading to `Main`.
   - Load `static/style.css` on the server, serve it at `/style.css`, and link it in the layout's document head.

5. **Verify the feature**
   - Check the page status, HTML content type, title, heading, and landmarks with Node.js built-in test tooling.
   - Verify that the linked stylesheet returns HTTP 200 with a `text/css` content type.
   - Run the development server, make a local HTTP request, and verify the TypeScript build.
