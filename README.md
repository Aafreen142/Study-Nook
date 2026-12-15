# Study Sanctuary Spark

What to build A flashcard study app that generates cards from a student's own course materials. Users create a deck, add their notes, and get flashcards they can study, edit and quiz themselves on.

No accounts. Save all decks and study progress in the browser so they're still there after a refresh. The app should feel calm, focused and encouraging, like a good study space.

Home: My decks - Show all decks as cards with the deck name, course, number of cards and % mastered. - A "New deck" button.

Step 1: Create a deck - Fields: deck name and course name. - Add materials: paste text, or upload .pdf, .docx, .txt or slide images. - Choose a card count (10, 25 or 50) and a card style: terms and definitions, concept questions, or a mix. - One primary button: "Generate flashcards."

Step 2: Review cards - Show every generated card in a list with its front and back. - Users can edit, delete or add cards before studying. - Tag each card with the topic it came from.

Step 3: Study mode - Show one card at a time. Click or press space to flip. - After flipping, the user marks "Got it" or "Still learning." - Use simple spaced repetition: "Still learning" cards come back sooner and more often. - Show progress during the session and a summary at the end.

Step 4: Quiz mode - Generate a 10-question multiple-choice quiz from the deck. - Show the score at the end with the missed questions and their correct answers.

Technical notes - Use Lovable AI to generate cards and quiz questions. Only use facts found in the materials. - Keyboard shortcuts while studying: space to flip, 1 for Still learning, 2 for Got it. - Mobile-friendly so students can study on their phones.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://study-sanctuary-spark.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/b12c7c81-0d19-41cd-b827-baaeb98d4eb3).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
