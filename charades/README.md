# Charades

Charades where Gemini guesses. Record a 5-second action, read the guess, mark it correct or wrong.

## Run

1. Add your key to `.env` in this folder:

   ```
   GEMINI_API_KEY=your-key
   ```

   Optional: `GEMINI_MODEL` (default `gemini-3.8-flash`).

2. Install and start:

   ```
   npm install
   npm run dev
   ```

3. Open http://localhost:3000 and allow camera access.

History (clips, guesses, marks) is stored in the browser on this machine. Every guess is a billed Gemini request.
