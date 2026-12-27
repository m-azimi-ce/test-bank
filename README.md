# Persian test bank

Run `npm start` and open [the local test bank](http://127.0.0.1:3000/). The app uses Node.js and works offline. It requires no package installation.

The **مدار منطقی** topic contains 364 questions across eight units. Choose units and a question count, then select **شروع تمرین**. The session samples without replacement. Answer explanations open on demand. Select a question image to open it at full resolution. The **منابع** menu and the link on each question open the original PDFs.

Question and answer images under `assets/questions/` preserve the Persian layouts, equations, diagrams, and tables from the PDFs in `sources/`. Chapter 3 questions 19 and 21 and chapter 6 question 81 have no correct option according to their source explanations. They appear in the bank with explanations and count separately in the results. Chapter 4 questions 26 and 31 and chapter 8 question 11 accept either option listed in their source keys.

To add another topic, append a topic with a unique `id` and a Persian `title` to `bank.json`. List its `units`, each with a unique ID within that topic, a title, a PDF path, and its question records. Each question record has its source `number`, its `correct` options (an array of numbers from 1 to 4, or an empty array when the source provides no valid option), and `question` and `answer` arrays. Each image record has an `asset` path, a one-based PDF `page`, and its pixel dimensions `width` and `height`. Use multiple image records in page order for items that span pages.
