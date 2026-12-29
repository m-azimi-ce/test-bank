# Persian test bank

Run `npm start` and open [the local test bank](http://127.0.0.1:3000/). The app uses Node.js and works offline. It requires no package installation.

Choose a topic (**مدار منطقی** has 364 questions in eight chapters, and **ریاضیات گسسته** has 471 in nine). Select chapters and a question count, then select **شروع تمرین**. Each session samples without replacement from the chosen topic and chapters. Answer explanations open on demand. Select a question image to open it at full resolution. The **منابع** menu groups the original PDFs by topic. Each practice question links to its original PDF page.

Question and answer images under `assets/questions/` preserve the Persian layouts, equations, diagrams, and tables from the PDFs in `sources/`. Questions that refer to an earlier test provide the referenced source material under **صورت سؤال مرجع**. Questions the source marks without a valid option retain their explanations and count separately in the results. When a source key lists two valid options, selecting either counts as correct.

To add another topic, append a topic with a unique `id` and a Persian `title` to `bank.json`. List its `units`, each with a unique ID within that topic, a title, a PDF path, and its question records. Each question record has its source `number`, its `correct` options (an array of numbers from 1 to 4, or an empty array when the source provides no valid option), and `question` and `answer` arrays. Each image record has an `asset` path, a one-based PDF `page`, and its pixel dimensions `width` and `height`. Use multiple image records in page order for items that span pages. The optional `contextQuestions` array lists the source numbers of referenced questions within the same chapter.
