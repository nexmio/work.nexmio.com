1. **Move a task.** Right-click a task in an epic and choose **Move to another epic…**. Pick another epic and press **Move**. The task, its steps, notes and log should be in the other epic, and gone from the first. Nothing about moving should show on the task itself.
2. **Step note in the log.** Open a task, press **Add note** on a step and save. Open the log: a dated line `Step "…": note added — …` should be there. Change the note and then clear it: `note changed` and `note removed` lines.
3. **Tick a step.** Tick a step and then untick it. The log gets `Step "…": done` and `Step "…": reopened`. Ticking the task itself adds nothing to its log.
4. **Old tasks.** Open a task you already had: its log and steps are unchanged.
