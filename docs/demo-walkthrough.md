# PostMortem Hub demo walkthrough

This walkthrough uses a clearly labeled simulated workspace incident alongside the three source-linked, read-only public examples. Do not present the simulated incident as a real customer event.

## 5-minute assessment demo

1. Sign in as the demo Engineer from the README.
2. Search `Cloudflare control plane power outage` and open the 2023 public report. Show the impact, contributing factors, source URL, and UTC timeline. Open the original source to show provenance.
3. Create a workspace incident for `Cloudflare control plane` with a title such as `Dashboard changes time out after facility power loss` and a description that mentions dashboard/API changes, a facility power issue, and unaffected public traffic. It is an illustrative local scenario, not a claim about a new real event.
4. Before submitting, pause after entering the title and description. Review the related resolved report, its matching evidence, and the recorded cause/fix. This draft lookup is read-only; the new workspace incident is only saved when you submit the form.
5. Submit the report, open it, and review the same related public match from the incident detail view.
6. If a suitable issue or pull request exists in a repository you control, paste its HTTPS GitHub URL into **Code work** and save it. The app validates the issue/PR URL, records the link in the timeline, and carries it into the Markdown export. It does not access GitHub or check whether the linked record exists.
7. Assign an owner, change the status to **Investigating**, and add a short timeline update.
8. Try **Resolved** before entering the cause and fix to show the resolution guard. Then record a cause and remediation and resolve the incident.
9. Add a prevention action with an owner and due date. Open **Follow-ups** in the sidebar to show the shared workspace action queue, owner/service search, status filter, and overdue filter. Open the parent incident from the row.
10. Before completing the action, show the open/overdue dashboard counts. Move it through **In Progress** to **Done** in the incident drawer and show its audit events and completion time in the exported Markdown.
11. Download the Markdown postmortem and show that it includes the linked code work, cause, fix, corrective actions, and attributed timeline.
12. Show dashboard metrics. The workspace record changes workspace totals; the three public examples do not. To demonstrate repeated-root-cause analytics, resolve a second workspace case on the same service with the same root-cause text (case and punctuation can differ).
13. Sign in as Admin and delete the simulated workspace incidents after the demo.

## Optional screenshots to capture during a presentation

- Dashboard: search panel, workspace metrics, and public report table.
- Incident details: a temporary test incident with related-match evidence, GitHub code link, resolution analytics, and timeline.

The repository contains this repeatable demo script rather than generated screenshots. Keep customer information, access tokens, and private repository URLs out of any screenshots you capture.
