1. Open **Tasks**. **All epics** shows a row for each epic: what you work on, what is next and what waits.
2. Press **+ New epic**, or choose an epic and write a task under **+ Add a task**.

![All epics, one row each](img/tasks-all.png)

3. Press the **dot** in front of a task to choose To do, Working on, Waiting or Done.

![The choices behind the dot](img/status.png)

4. Press a task's **name** to see its steps, write what happened or start a timer. **↑** and **↓** go through the tasks.

![The quick look at a task](img/quick-look.png)

5. To say more about a step, hold the mouse over it and press **Add note**.

<!-- more -->

## Tasks and epics

A task in Nexmio Work is an ordinary line in an ordinary page: `- [ ] Renew the licence`. Nexmio Work reads these lines in **every** page, but only a page with the tag `epic` is an epic (**New epic** adds it for you). Loose tasks wait under **Loose tasks** (press **Make an epic** to list one), so a checklist in an ordinary page does not become an epic by accident. The agenda of a meeting note is not tasks. Press **Tasks** in the navigation at the left, or **Ctrl/Cmd+Shift+T**. The pages stay yours: without Nexmio Work the lines are still a checklist in any Markdown editor.

Go to another area and back with **Tasks**, and you see the task or epic page you left. Press **Tasks** once more for the list.

### Follow up

Press **Follow up** in the left panel, under **All epics**, to see every open task in one list, with the ones left alone longest first. Each row shows the task's epic and when it was last touched (a step, a note, the status or the log counts). A task not touched for 14 days or more says "Not touched for 23 days". Press the arrow at the start of a row to see its steps and notes, or the title to open it. Choose **Working on**, **Waiting** or **To do** to see only those, **Not touched for** to hide tasks touched lately, and **Sort by** to change the order.

### Tasks on a page

A page shows **3 tasks** in its header when tasks belong to it: tasks whose line links to the page, and the tasks in the epic made for it. Press it to see them with their epic and status, and press one to open it.

### Epics

**Keep an epic open.** An epic is done when all its tasks are done, and then it moves to **Finished epics**. For a customer or a project where tasks keep coming, open the epic and choose **Keep open for ongoing tasks** in its **More** menu. The epic stays among the open ones and says **Ongoing**, and you add the next task as it comes in. Turn it off to let the epic finish.

The epics of a project stand under the project's name at the left, the others under **Other epics**. An epic made for a plan says **Part of the plan “…”** above its tasks, with **Open the plan**. **More** has New epic, Rename, Open the page, Open the epic page, Move this epic up or down and Delete.

**Put things in your own order.** Hold the mouse over an epic, a task or a step: the small arrows move it one place up or down (or press **Alt+↑** / **Alt+↓** on it). A task moves with its steps, page and log, and keeps its place in the page, so the file has the same order. The order of the epics is kept in the vault.

**Change a name or delete.** Titles are text, not fields, so nothing changes by a slip. Hold the mouse over an epic, a task or a step: the **pencil** opens a field (Enter saves, Esc goes back), the **waste bin** deletes. An epic or a task asks first and says how much goes with it; a step goes at once, and **Undo** in the message puts it back at the end. Everything stays in the version history of the page.

There are no due dates, no Today and no Later: a task is there to keep track of the work and its steps. Each task shows the day it was made.

- **New epic** (at the top of the panel at the left, and under **More**) asks for a name and makes a page in the folder **Tasks** (shown in the Inbox). The tasks are written in that page, so it also works in any other editor.
- A task you make from a page elsewhere (**As a task** over selected text, or **Find tasks in a page**) goes into an epic of its own for that page: a page in **Tasks** with a `source:` line that points back. The page you were in is not changed. A page where you typed `- [ ]` yourself is an epic too.
- Open an epic to add tasks, **Go to the epic's page**, go to the page it **Came from**, or **Suggest steps from the page**: the AI reads the page (and the page it came from) and suggests the next tasks, and only the ones you choose are added.
- Delete the page and the epic and its tasks disappear from the lists (History still has the page).
- A task typed in the write-it-down box goes into the epic you choose under **Into**, or a new one (**+ New epic…**). In a meeting it is the epic of the meeting, otherwise the one you used last. Nexmio Work never makes an epic by itself.

### One task

**Open as full page** in the quick look shows the whole task. On the left is what you write (the page, the steps and what has happened); the card on the right has the **status** (To do, Working on or Waiting), the day it was **made**, and buttons to its epic and its page. When the status is **Waiting**, the card also asks who or what the task **waits for** (a few words, shown in the lists), and lets you pick a **task** it waits for: it says **Ready** when that task is done. The way back at the top goes to its epic.

- **Note** is a few lines about the task that are not part of the log: what it is about, who to ask. It is saved when you leave the box. An epic has a note too.
- **Steps** are small tasks under the task. The next step is marked. Click a step's text to change it (Enter saves, Esc puts it back), and use the arrows to move it. Press **Break it down** and the AI suggests steps; you choose which ones stay, and nothing is written until you press Add. It needs a local AI that is running.
- **Move to another epic:** right-click the task and choose **Move to another epic…**, choose the epic and press **Move**. The task goes there with its steps, notes and log. A task under **Loose tasks** is moved with **Move it into an epic** on its page.
- **A note on a step** is one line under it, shown faded: what you wait for, who answered. Hold the mouse over the step (or Tab to it) and press **Add note**; press the note to change it. **Enter** saves, **Esc** goes back, and an empty line removes it. It moves with the step. Each time you write, change or remove a note, or tick or untick a step, a dated line is added to the task's log (**What has happened**), for example `Step “Install the client”: note added — …`.
- **What has happened** is a log. Write a line and it gets today's date. A change of status is written there too. It reads as a timeline. Hold the mouse over a line: the **pencil** changes its text and date, the **bin** deletes it (History of the page still has it). **Write a status line from the log** asks the AI for one line about where the task stands, from the log, the steps and the page.
- Click the **title** to rename the task. **Show Markdown** shows its lines as written. In the card, **Epic: …** opens its epic and **Open the page** opens the page the task is written in.

### How it looks in the file

```
- [ ] Renew the Acme licence #acme status:waiting made:2026-10-12
  Only for the Acme office.
  - [x] Send the price list
  - [ ] Ask Peter about a discount
    Peter is back on Monday.
  - 2026-10-14 Mette wants 40 users.
  - 2026-10-16 Waiting for Peter.
```

Under a task, indented: plain text is its **note** (indented further under a step, it is that step's note), checklist lines are its **steps**, and list items that start with a date are **what has happened**. Each is on its own line in any Markdown editor. `status:` is a plain word you can type yourself; what a waiting task waits for, and the task it waits for, are not in the page: Nexmio Work keeps them in its own file, `.vault/meta.json`, so the line stays clean; `made:` is written by Nexmio Work when it makes a task (a task you write by hand simply has no date). Older files with `>` lines for the page and the log, or words like `due:`, still work: Nexmio Work reads them and leaves them as they are. If you change a task in the page while the list is open, press the Tasks icon again to read the list again.

### Find tasks in a page

Open a page, then open an epic in Tasks and choose **AI → Find tasks in the open page** (or use the command palette). The local AI reads the page and suggests tasks. You choose which ones to keep, and only those are added to the epic of that page. Tasks it already has are not added twice.

### Ideas

**Ideas** is its own area: press **Ideas** in the navigation. The ideas are cards in three columns, **Open**, **Used** and **Archived**. Write an idea in the line at the top and press Enter, or press **Ctrl/Cmd+Shift+N** from anywhere. A card shows the whole idea and its page; **To task**, **To plan…** (a part of a project's plan, at the top or under a part) and **To page** turn it into something (it stays under Used, so nothing is lost), **···** has Edit, Archive and Delete, and pressing the idea opens it to read and change with a small page. The list panel at the left is hidden here; the panel button in the top bar shows it. An idea is a dated line in the page `Ideas` in the vault root (hidden from the file tree), for example `- 2026-10-19 Use Nexmio Work for the weekly status #work`, with its page indented under it.

- **Make a task** asks which epic it goes into, and puts the idea there, with the idea's note as the task's note. **Make a page** makes a page in the folder for pages made from ideas (**Settings → Pages and backup**) with the idea's note in it, and opens it. The idea stays under _Used_, so nothing is lost.
- **Archive** takes an idea out of the way; **Bring back** makes it open again.
- Select text in a page and choose **As a task** or **As an idea** in the bar that appears, to write it down without leaving the page.

### Write it down from anywhere

Each kind has its own box. **New → Task** and **New → Idea** (on the start page, in **File**, and in the command palette) open only that box: **New task** or **New idea**. A task goes into the epic you choose under **Into**. **Ctrl/Cmd+Shift+N** (**File → Write it down…**) asks first: press **T** or **I**. In a meeting and on the start page there are two buttons, **+ Task** and **+ Idea**; the box stays open after saving, so you can write the next one. A page is **New → Page** (Ctrl/Cmd+N), and an idea can become a page later. The page you are writing is not changed.

### Timer

Start a timer under **Tasks → Time**. While it runs, the right panel appears with the **Timer** and keeps going beside the page you are writing, so you can write a page while it runs. To start one:

- **On a new task:** write what you are doing, choose the epic it belongs to (or press a tag, and the epic that has that tag is chosen), and press **Start timer**. The task is made in that epic and the timer starts on it. With **No epic (Loose tasks)** it goes into the page **Loose tasks**; open it later and press **Move** to put it into an epic.
- **On a task you have:** press **Start timer** in the quick look, on the task's page or on the epic's page, or press **Start** in the list under **Or start on a task you have**.

A running timer shows its clock in the Timer tab and in the status bar at the bottom. Only one timer runs at a time: starting another one stops the first and writes its time. Press **Stop**, and one line is added to the task's log, for example `⏱ 1 h 20 min · 09:00–10:20 · what you did` (you can write a note for the line before you stop). It is ordinary text in the page, so any editor reads it. The start of a running timer is kept on this computer, so it survives closing Nexmio Work.

### Time

**Time** at the bottom of the Tasks panel shows what each task took, from the time lines in the logs. Choose a **tag** (a task counts for the tags of its epic too) and a **period** (this week, this month, last month, this year or all time), and see the total, the number of entries and the tasks, **By task** (open one to see each entry with its hours and note) or **By day**. **Copy as CSV** copies the entries for a spreadsheet or an invoice. A task that has had a timer shows its total on its row in the list, for example `⏱ 6 h 10 min`.

### Look back

**Look back** at the bottom of the Tasks panel shows a week in one place: the tasks you finished and the ones that moved on (worked on, now waiting), the time logged by epic, the meetings with what was decided, and the pages you wrote. A week runs from Monday; this week ends today. **Before** and **After** go a week back and forth, and **Project** shows only one project. Each line opens its task, meeting or page. **Copy as a status report** puts the week on the clipboard as a short list (Markdown) to paste in a mail or a page. **Write it for me** lets the AI write a few sentences from that list in the AI queue, in the language of your pages; it gets only the list, never your pages, and nothing is written unless you press **Save as a page**. With a cloud AI and all projects, a project marked Local AI only is left out of what the AI gets. Nexmio Work notes the day a task is ticked or unticked in its history, so Look back can find it (tasks ticked before this version are not counted).

### Tags on tasks and epics

A task or an epic can have tags, the same tags as on pages, for example a customer. In the quick look, on the task page and at the top of an epic, **Add a tag** (the tags you already use are offered as you type) and the cross takes one off. A tag on a task is written as `#tag` in its line; a tag on an epic is written in its page's properties, and it counts for all the tasks in the epic (shown dashed on the task). At the top of the Tasks panel the tags in use are listed: press one to see only the epics and tasks that have it, and press it again to see everything. Search finds them with `tag:name`.

## Tag a page as an epic or a meeting

**···** above a page has **Tags…**, which lists what the page can be: a **Meeting** or an **Epic**. Tick one and it is written in the page's properties (`tags: [epic]`), and the page stays where it is. A page tagged Epic is listed with your epics; a page tagged Meeting gets **Start meeting**. You can write the tag yourself in the properties too.

## A page for a task

A task can point at a page of its own. On the task page, **Linked page** has **Link a page…** (a page you already have) and **Make a page for this task**. The link is written in the task's line as `[[the note]]`, so it works in any Markdown editor. A small chip with the page's name shows in the list; a click opens the page. **Unlink** takes the link off the task and leaves the page alone.
