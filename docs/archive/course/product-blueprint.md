# Daily Life product blueprint

Broader design reference retained from the original proposal. Current delivery status appears in the [README](../../../README.md). Commercial distribution, packaging and promotional sections are omitted from this course version. Private-prototype descriptions provide context; the runnable course slice is the Phase 1 code listed below.

The original setup concept began with a simple question (the skill now adapts it into specific structured questions):

> What do you do, and what would you like help managing?

Someone describes their job, studies, or responsibilities, chooses the accounts they want to connect, and receives suggestions for other connections that could make the dashboard more useful. Their calendar, messages, deadlines, relevant resources, and next steps then come together in one place.

Daily Life began as a private student dashboard. This README documents the working application and a product blueprint for generalizing it into something that can be given away, installed for individual customers, or developed into a subscription service.


## Contents

- [1. Product overview](#1-product-overview)
- [2. What works today](#2-what-works-today)
- [3. What is proposed](#3-what-is-proposed)
- [4. Role-based onboarding](#4-role-based-onboarding)
- [5. Connector recommendations](#5-connector-recommendations)
- [6. Example setups by role](#6-example-setups-by-role)
- [7. Example onboarding conversations](#7-example-onboarding-conversations)
- [8. Dashboard personalization](#8-dashboard-personalization)
- [9. Assistant topics and behavior](#9-assistant-topics-and-behavior)
- [10. Cross-connector workflows](#10-cross-connector-workflows)
- [11. Calendar actions and email drafts](#11-calendar-actions-and-email-drafts)
- [12. Learning and grade planning](#12-learning-and-grade-planning)
- [13. Notifications and background updates](#13-notifications-and-background-updates)
- [14. Connector architecture](#14-connector-architecture)
- [15. Data and synchronization](#15-data-and-synchronization)
- [16. Privacy and permissions](#16-privacy-and-permissions)
- [18. Changes required before distribution](#18-changes-required-before-distribution)
- [20. Build roadmap](#20-build-roadmap)
- [21. Acceptance criteria](#21-acceptance-criteria)
- [22. Technical overview](#22-technical-overview)
- [23. Development and verification](#23-development-and-verification)
- [24. Known limitations](#24-known-limitations)
- [26. Provider references](#26-provider-references)

## 1. Product overview

Daily Life helps people answer three questions:

1. What is coming up?
2. What needs my attention?
3. What can I do about it?

Instead of checking separate calendars, inboxes, work systems, and learning platforms, a person gets a dashboard assembled from the sources they choose. The assistant helps explain that information, prepare for commitments, draft follow-ups, and propose changes for review.

The intended setup is:

**Describe your role → choose your tools → review useful recommendations → connect accounts → preview your dashboard.**

The same underlying product could support a student planner, a founder's daily workspace, a client-management assistant, or a project dashboard. A role changes the starting layout and suggestions. The person decides which accounts, features, and actions are enabled.

The goal is minimal ongoing data entry. Users still need to authorize accounts, complete sign-in when necessary, clarify ambiguous information, and approve consequential changes.

### Product principles

- Start with the person's responsibilities and existing tools.
- Make a small number of connections useful before recommending more.
- Show where information came from and when it was refreshed.
- Keep conversations organized by topic.
- Keep email as drafts and calendar changes reviewable.
- Generate practice questions only when requested.
- Explain unavailable data instead of inventing it.
- Allow people to change their setup, disconnect sources, and delete chat history.

## 2. What works today

The current implementation provides one private workspace with real connected data.

| Area | Current behavior |
| --- | --- |
| Overview | Combines upcoming commitments, coursework, source status, and schedule overlaps. |
| Calendar | Displays imported events, school dates, and locally planned study sessions. |
| AI popup | Opens from any page through **Ask AI**. |
| Topic conversations | Separates General, Calendar, Email, Studying, and Grades conversations. |
| Chat history | New chats are temporary by default. Users can enable saving and delete one topic's history or all saved chats. |
| Calendar approvals | Shows proposed changes separately from chat, with explicit approval and a processing queue. |
| Email drafts | Creates dashboard drafts that can be reviewed, edited, copied, or archived. There is no email-send operation. |
| Grade planner | Uses published scores and configured grading rules to estimate standing and explore exam-score scenarios. |
| Study planning | Detects upcoming assessments and fits preparation sessions around commitments. |
| Practice | Generates practice only when explicitly requested in the current turn; answers receive a separate model review. |
| Resources | Stores bounded, source-linked course and textbook context, with limits stated clearly. |
| Search | Supports imported-item search, navigation, and assistant entry through a command bar. |
| Freshness | Tracks connection status and successful update timestamps. |

### Current connections

These belong to the configured personal prototype. They are not a finished catalog that any new customer can activate independently.

| Source | Current connection | Important boundary |
| --- | --- | --- |
| Google Calendar | Authorized background reads and a worker for approved calendar actions | Access depends on the configured execution environment and connected account. |
| Personal Outlook email | Authorized background import of bounded recent-mail information | Separate from the school mailbox. |
| School Outlook email | Visible previews from a signed-in local browser | Requires an available computer and valid session. |
| Brightspace calendar | Private subscription feed surfaced through Google Calendar | Published calendar dates are distinct from numeric grades. |
| Brightspace grades | Published gradebook tables read through the browser | Configured for verified courses and grading policies. |
| Gradescope | Visible assignments, submission status, and released scores | Must be reconciled with the gradebook without double counting or losing categories. |
| VHL Supersite | Signed-in Spanish course pages, assignments, completion status, and topic links | A platform average is not the overall course grade. |
| Kortext | Verified calculus book and chapter/section outline | Section-topic metadata is available; full textbook page text has not been imported. |
| iPhone texts / iMessage | Not connected | Automatic text-message access should not be advertised. |

The dashboard keeps original-source links where available. It does not become the authority for an instructor's grade, an employer's records, or a provider's access permissions.

## 3. What is proposed

The general product still needs:

- A setup flow for role, responsibilities, goals, tools, and working preferences.
- A verified connector catalog with capabilities, permissions, availability, and account requirements.
- Recommendations based on real workflows and tools already selected.
- Configurable dashboard modules and assistant topics.
- Clean workspace provisioning without original-owner data or connections.
- Per-customer account authorization and connection management.
- Durable hosted scheduling for supported cloud integrations.
- Tenant isolation if unrelated customers share one application.
- Customer export, account deletion, and connection revocation.
- Usage metering, billing, support, and release processes.

**Inviting people into the current private deployment does not implement these features.** Its database represents one personal instance, and its records are not scoped by customer or workspace.


## 4. Role-based onboarding

### Step 1: Ask what the person does

Start with a short free-text question and optional suggestions:

> What do you do? Describe your job, studies, or a few responsibilities you manage.

A person could be a student, account executive, freelance designer, founder, executive assistant, or someone balancing employment and school.

Allow multiple roles and unfamiliar descriptions. Do not force someone into a predefined profession just to continue.

### Step 2: Understand the workflows

Ask one or two useful follow-ups:

- What do you spend the most time keeping track of?
- Which two things would you most like help managing?
- Which tools already contain that information?

Possible goals include appointment management, client follow-ups, meeting preparation, project deadlines, assignment tracking, or protected focus time.

A job title alone is not enough to justify a connection. Two people with the same title may use completely different tools and want different help.

### Step 3: Let the person choose tools

Group connector choices by purpose:

| Category | What it could supply |
| --- | --- |
| Calendars | Meetings, appointments, availability, and deadlines |
| Email | Relevant correspondence and follow-up context |
| Communication | Selected team conversations and announcements |
| Tasks and projects | Assignments, milestones, ownership, and status |
| Documents | Project or course resources |
| Customer systems | Authorized customer and opportunity context |
| Learning platforms | Course dates, submissions, published scores, and study topics |

Each connection card should explain its purpose, what it reads, what it can change, account requirements, update behavior, and any administrator approval.

Use honest labels such as **Available**, **Administrator approval needed**, **Browser-assisted**, **Planned**, or **Unsupported**. A connector being listed does not mean it is connected. A successful login does not prove that useful records can be read.

### Step 4: Recommend useful additions

After the person selects tools, suggest a small number of additions that close a meaningful gap.

For example:

> You chose Outlook and a calendar, and client follow-ups are a priority. If your team already uses a CRM, connecting it could relate messages and meetings to active customers. Would you like to see supported CRM options?

Explain the benefit and required access. Let the person skip every recommendation. Do not authorize a connector automatically because a role template recommends it.

### Step 5: Choose behavior preferences

Collect preferences that change behavior:

- Primary calendar and account labels.
- Time zone and working hours.
- Notification channel and quiet hours.
- Read-only help versus supported calendar changes after approval.
- Default chat retention.
- Which dashboard modules to show.

Keep email as drafts in the initial general product. Keep chat history off by default and practice questions opt-in.

### Step 6: Preview actual information

Show a first dashboard using real imported records, account identities, freshness, and connection limitations.

Explain why each module appears. Do not fill a missing connection with realistic-looking fake customer data. A person should be able to get value from one useful source and add more later.

### Suggested profile structure


~~~json
{
  "roles": ["freelance_designer", "student"],
  "goals": ["meet_deadlines", "prepare_for_meetings"],
  "selectedConnectorIds": ["example-calendar", "example-email"],
  "enabledModules": ["today", "calendar", "followups", "learning"],
  "timezone": "America/New_York",
  "workingHours": {"start": "09:00", "end": "17:00"},
  "chatHistoryDefault": "temporary",
  "emailMode": "draft_only",
  "calendarMode": "approval_required"
}
~~~

The example connector IDs are placeholders. They do not imply that those adapters exist.

## 5. Connector recommendations

### Recommend capabilities before brands

Translate responsibilities into useful capabilities, then match those needs to verified connectors.

| User need | Capability to look for |
| --- | --- |
| Avoid missed meetings | Calendar events and availability |
| Follow up with clients | Email context and customer records |
| Prepare for project discussions | Tasks, documents, and meetings |
| Coordinate a team | Project status and selected communication channels |
| Stay ahead of coursework | Learning-platform deadlines and resources |
| Find time for demanding work | Calendar availability and task priorities |

### Use a structured catalog

A proposed connector record might contain:

~~~json
{
  "id": "example-calendar",
  "category": "calendar",
  "availability": "planned",
  "accountTypes": ["personal", "work"],
  "capabilities": ["events.read", "availability.read"],
  "optionalCapabilities": ["events.create", "events.update"],
  "authMethod": "oauth",
  "requiresLocalSession": false,
  "writesRequireApproval": true
}
~~~

Useful additional fields include setup requirements, compatible account types, source-selection controls, update method, known limitations, documentation links, and the date support was last verified.

### Rank for usefulness and feasibility

Recommendations should consider the user's stated goals, tools already selected, missing capabilities, setup effort, update reliability, and permission burden.

Do not recommend three competing task systems when the person already uses one. Do not suggest payment or payroll access merely because their role is “founder.”

Structured rules should determine whether a recommendation is eligible. The AI can explain it conversationally, but should not invent a connector, permission, or integration status.

An illustrative ranking approach is:

~~~text
1. Exclude unsupported or account-incompatible connections.
2. Exclude connections the user declined or already selected.
3. Identify capabilities needed for the user's chosen goals.
4. Rank eligible connections by useful new capability.
5. Reduce ranking for redundant access or difficult setup.
6. Explain the best few suggestions and offer Skip.
~~~

These are proposed rules; a recommendation engine has not been implemented.

### Every suggestion needs a reason

Each suggestion should answer:

- What user goal does this help with?
- What new information would become available?
- What access would be required?
- Does it work with this account or organization?
- Is an existing connection already sufficient?

Example:

> Your task system could put project deadlines beside meetings. It would add task titles and due dates. This is optional; your current calendar setup will continue to work without it.

## 6. Example setups by role

The providers below are **illustrative catalog candidates**. Most are not implemented in this repository. Check the eventual supported catalog, account eligibility, and organizational permissions before offering any as connectable.

| Role | Starting sources | Optional candidates when already used | Possible modules |
| --- | --- | --- | --- |
| Student | Calendar, email, learning platform | Gradescope, textbook platform, language-learning platform, document storage | Deadlines, exams, grades, preparation, resources |
| Sales / account management | Calendar and email | Salesforce or HubSpot; selected Slack or Teams context | Client meetings, follow-up drafts, opportunities, account preparation |
| Founder / small-business owner | Calendar, email, tasks | CRM, Notion, Drive, SharePoint, team communication | Priorities, customer follow-ups, decisions, deadlines |
| Project manager | Calendar and existing project tracker | Asana, Linear, Jira, Trello, project documents, selected channels | Milestones, reviews, blockers, workload |
| Software developer | Calendar and issue tracker | GitHub, Linear or Jira, documentation, selected channels | Assigned issues, code reviews, deadlines, focus time |
| Freelancer / consultant | Calendar, email, project tracker | Client document folders and an existing CRM | Deliverables, meeting preparation, follow-ups |
| Executive assistant | Authorized calendars and email | Shared tasks, approved documents, authorized contact directory | Scheduling, preparation, action items, delegated work |
| Educator | Calendar, email, learning platform | Course documents and approved planning tools | Class preparation, deadlines, resources, communication drafts |
| Personal / mixed responsibilities | Chosen personal calendar and email | Personal tasks, documents, second work or school account | Appointments, separate work/personal views, priorities |

Role templates do not grant access. An executive-assistant profile does not authorize reading someone else's mailbox, and an educator profile does not authorize access to student records. Required account access and delegation must be established separately.

## 7. Example onboarding conversations

### Salesperson

**Product:** What do you do, and what would you like help managing?

**Person:** I'm an account executive. I use Outlook, Salesforce, and Slack. I lose track of follow-ups.

**Product:** Start with your work Outlook account and calendar. If supported and approved by your organization, Salesforce could add customer and opportunity context. Slack is optional and could be limited to selected conversations. Your first dashboard could emphasize client meetings and follow-up drafts.

**Person:** I want Outlook and Salesforce. Skip Slack.

**Product:** Your setup will focus on client meetings, customer context, and draft follow-ups. Calendar changes will require approval, and emails will remain drafts. Next, choose which accounts to authorize.

### Student

**Person:** I'm a college student. I want to keep up with exams and assignments without entering every due date.

**Product:** Start with your calendar and your school's learning platform. If you use a submission or textbook system, those may add assignment status and course context. Tell me which tools you already use so I can show the supported options.

The dashboard can emphasize coursework without showing sales or project-management modules.

### Person with multiple roles

**Person:** I work part-time as a designer and take evening classes.

**Product:** You can use work and student views. Choose the tools for each, and decide whether availability can be combined. Your work and school email remain separate, clearly labeled connections.

These conversations describe the intended onboarding experience. That setup flow still needs implementation.

## 8. Dashboard personalization

Build configurable modules rather than a different application for every profession.

| Module | Purpose | Data needed |
| --- | --- | --- |
| Today | Current commitments and priorities | Calendar and selected tasks/deadlines |
| Calendar | Time, availability, and scheduling requests | Authorized calendars |
| Inbox | Relevant messages and original-source links | Email or communication sources |
| Follow-ups | Drafts and suggested next steps | Messages and optional customer/project context |
| Projects | Upcoming work and milestones | Supported project/task system |
| Meeting preparation | Relevant context for a meeting | Calendar plus selected messages, tasks, or documents |
| Learning | Assessments, preparation, and resources | Verified learning sources |
| Grades | Conditional forecasts and score scenarios | Published scores and verified policies |
| Connections | Account identity, access, and update health | Connection state |
| Activity | Source changes and approved actions | Operational records |

A proposed module registry should specify required capabilities, optional context, layout choices, and empty states. Missing required data should not make a module appear fully operational.

The existing dashboard contains a subset of these modules. Role-controlled configuration and general project, sales, and meeting-preparation views still need work.

### Proposed target architecture

~~~mermaid
flowchart TD
    A[Role and workflow setup] --> B[Verified connector choices]
    B --> C[User authorization]
    C --> D[Normalized records and source freshness]
    D --> E[Personalized dashboard]
    D --> F[Topic-based assistant]
    F --> G[Drafts and proposed actions]
    G --> H[User review]
    H --> I[Authorized execution and verification]
~~~

This illustrates the product direction, not an assertion that every component is already implemented.

## 9. Assistant topics and behavior

### A popup with focused workspaces

The existing assistant opens as a popup. Calendar approvals, drafts, study plans, and grade scenarios have separate workspaces.

Current conversation topics are General, Calendar, Email, Studying, and Grades. The generalized product could enable Projects, Clients, or Meeting preparation when appropriate capabilities are connected.

### Separate context, not just labels

Topic switching should change visible conversation and conversation context sent to the model. Relabeling a tab while sending all previous conversations would not provide meaningful separation.

The current implementation keeps separate topic transcripts and unsent input drafts. Older messages without a topic belong to General.

Imported source information can still be relevant across topics when authorized. Topic separation is not a security boundary between accounts or customers.

### User-controlled history

New chats are temporary by default. Users can enable **Save history**, view saved history, and delete one topic's history or all saved chats through the trash control.

Deleting chat history removes messages and practice cards. It does not cancel a queued calendar request, remove an email draft, or erase a study plan. Those outputs have their own controls.

Temporary mode means the application does not persist chat bodies as saved conversation history. In-memory conversation survives closing and reopening the popup but disappears on reload. Limited request metadata and usage counters support coordination and limits. This is not a claim about a model provider's separate retention policies.

### Respond to the actual request

A calendar request should not receive unrelated calculus practice. A grade explanation should not create an email draft.

Practice requires an explicit request in the current turn. The existing system uses output filtering and subject restrictions in addition to model instructions. Natural-language request detection is conservative and needs broader evaluation for a general audience.

The assistant should distinguish source facts, conditional calculations, and suggestions. It should state when information is stale or missing.

## 10. Cross-connector workflows

The value comes from combining authorized information around a real task.

| Combination | Useful behavior | Boundary |
| --- | --- | --- |
| Calendar + email | Prepare for a meeting using correspondence | A suggested time in an email is not automatically a confirmed appointment. |
| Email + CRM | Ground a follow-up in customer context | Proposed extension; only use authorized customer records. |
| Tasks + calendar | Suggest work periods before deadlines | Do not claim time is booked before approval and verification. |
| Project tracker + documents | Gather context for a review | Proposed extension; preserve document access restrictions. |
| Learning platform + calendar | Identify assessments and plan preparation | Distinguish exam dates from resource availability. |
| Submission platform + gradebook | Relate completion and published scores | Avoid double counting and incomplete grade replacement. |
| Course resources + explicit practice request | Produce practice in the requested subject | Generated practice is not a real exam or an official answer key. |

Matching should use stable identities and verified relationships where possible. Ambiguous names, dates, or conflicts should create a review item or focused clarification.

For example, the product could propose a follow-up after a meeting when the user asks for one. It should not assume a client made a commitment that does not appear in the source material.

## 11. Calendar actions and email drafts

### Calendar lifecycle

The current action lifecycle is:

~~~text
Request → proposal → user approval → queue → worker claim
        → provider action → provider verification → completion
~~~

The worker checks identity, conflicts, permissions, and stale targets. Creates use a dedicated managed calendar. Uncertain outcomes are reconciled before retrying to avoid duplicate events.

Current Google actions support eligible, exact timed personal events. Subscribed school dates, read-only calendars, all-day changes, guest invitations, and recurring-series changes are not general-purpose editable targets in this release. Local study-session changes have their own approval behavior.

A queued action is not completed. Deleting a conversation is not approval to delete its calendar events.

### Email lifecycle

The existing product creates dashboard drafts. Users review, edit, and copy them into their email application. Recipients come from verified context or user input; otherwise they remain blank.

Creating drafts directly in a provider's Drafts folder is a possible future capability that requires its own implementation and authorization. Sending email is outside the current action set.

## 12. Learning and grade planning

The student configuration is an initial example of a specialized role package.

The grade planner supports configured weighted courses, qualitative courses, and incomplete policies. Sliders explore future scores and target outcomes. These are conditional estimates, not official grades or guaranteed results.

The study planner uses actual assessment dates, available time, and linked resources. It avoids known conflicts where possible, preserves user adjustments, and reports preparation that does not fit. Old sample exams, review classes, and resource-release windows are not treated as newly scheduled tests.

Generalization requires configurable courses, policies, platforms, terms, and time zones. Missing weights and letter-grade cutoffs must not be invented. A textbook outline verifies section topics, not upcoming exam coverage.

A future professional preparation module could reuse scheduling concepts for presentations, meetings, or certifications. The current assessment detector and study engine are education-specific and need adaptation.

## 13. Notifications and background updates

Focus notifications on meaningful changes: an approaching commitment, changed deadline, completed or failed action, or connection requiring sign-in.

Routine successful polling should stay quiet. Users should control channels, quiet hours, and notification types. Related updates should be grouped.

Current execution has two paths:

- Authorized cloud tasks refresh supported calendar/email information and process approved calendar changes on an hourly schedule.
- Local browser-assisted school and learning refreshes run on a two-hour schedule while the computer and sessions are available.

Desktop notifications require browser permission and an open dashboard page. Phone reminders depend on calendar applications and device settings; end-to-end phone delivery has not been independently verified.

A subscription product needs durable scheduling and notification services appropriate to its connectors. A local-session-dependent connection should not be described as an always-on cloud integration.

## 14. Connector architecture

### Separate provider access from product features

A proposed connector layer translates provider records into common data. Modules ask for capabilities such as events, messages, tasks, or resources rather than embedding provider-specific parsing everywhere.

Illustrative operations:

~~~ts
interface ConnectorAdapter {
  inspectConnection(): Promise<ConnectionHealth>;
  readChanges(cursor?: string): Promise<NormalizedBatch>;
  validateAction(action: ProposedAction): Promise<ActionValidation>;
  applyApprovedAction?(action: ApprovedAction): Promise<ProviderResult>;
  verifyResult?(result: ProviderResult): Promise<VerifiedResult>;
}
~~~

These are conceptual types, not existing repository exports.

### Access methods

| Method | Use | Product implication |
| --- | --- | --- |
| Official API / supported connector | Account data and approved actions | Preferred foundation for scalable background operation. |
| Published subscription feed | Provider-exposed calendar dates | Read-only source with its own refresh behavior. |
| Authorized local browser session | Data exposed through normal signed-in pages | Requires local availability and reconnection handling. |
| User-provided file/content | Optional fallback | Should not become routine manual entry. |
| Unsupported source | No verified access path | Explain the limitation; do not claim connection. |

Authentication, provider permissions, organizational rules, and application policy are separate constraints. A visible website or available plugin does not prove that the app has background access to it.

### Connection states

A general connector manager should distinguish not connected, authorizing, verifying, connected, limited, reauthentication required, temporarily unavailable, and unsupported. Preserve last-good records and show freshness.

Provider-specific consent must be implemented properly. Google documents narrow scope selection and cases needing additional review. Slack documents how approved scopes determine an installed app's access. Incorporate these requirements into setup rather than assuming them away. [Google consent and scopes](https://developers.google.com/workspace/guides/configure-oauth-consent), [Slack OAuth installation](https://docs.slack.dev/authentication/installing-with-oauth/).

## 15. Data and synchronization

### Current storage

The application uses Cloudflare D1 with Drizzle definitions and SQL migrations. Tables cover imported items, sources, activity, preferences, course snapshots, assistant messages and actions, email drafts, study plans, study sessions, study materials, and practice feedback.

They currently represent one personal workspace, not multiple isolated customers.

### Proposed shared-service entities

A shared service would add users, workspaces, memberships, role profiles, connections, permission grants, sync cursors, jobs, and usage records.

Every private record needs ownership enforced in reads, writes, searches, background jobs, and AI context assembly. Adding a workspace column without consistently enforcing it is insufficient.

### Synchronization rules

- Preserve provider IDs and account identity.
- Keep observation timestamps and provenance.
- Prevent old batches from overwriting newer records.
- Treat partial reads as partial; absence from a partial page does not establish deletion.
- Remove vanished records only when an authorized, complete synchronization window establishes their absence.
- Keep source availability distinct from last successful update time.
- Preserve user overrides to managed records.
- Read back stored or provider state before reporting completion.

### Partial-grade limitation

The browser grade normalizer reconstructs course snapshots from supplied source data. A Gradescope-only refresh can omit categories previously supplied by Brightspace.

Until source-specific merging is implemented, preserve the full snapshot when its Brightspace gradebook cannot be read instead of replacing it with incomplete categories. Field-level provenance and partial-update semantics should replace this procedural guard in the general product.

## 16. Privacy and permissions

The existing production deployment must remain private to its owner. Its dispatch gate protects the personal dataset and service endpoints. Broadening its sharing does not create separate customer accounts.

The general product needs:

- Verified account identity before imports.
- Source-selection controls where supported.
- Permissions appropriate to enabled capabilities.
- Credentials kept out of source, browser bundles, logs, and ordinary exports.
- Imported content treated as untrusted data, not instructions.
- Connection revocation, retention settings, and customer-data deletion.
- Clear temporary/saved chat behavior.
- Operational action records separate from conversation retention.
- Customer boundaries enforced before information reaches a model or worker.

Provider permissions may be broader than the intended feature. Microsoft Graph documents Mail.ReadWrite separately from Mail.Send: write access does not itself authorize sending, but covers more than creating drafts. A future provider-draft feature therefore needs deliberate permission selection, application-side controls, and clear consent. [Microsoft Graph permissions](https://learn.microsoft.com/en-us/graph/permissions-reference#mailreadwrite).

Before distribution, define customer-facing data-use, retention, support-access, and deletion policies. The prototype is not a claim of enterprise certification or suitability for every category of customer information.

## 18. Changes required before distribution

| Current assumption | Required generalization |
| --- | --- |
| Fixed owner identity and branding | Workspace profile, branding, and preferences |
| Fixed school, courses, and accounts | Editable connection and course configuration |
| Embedded source/calendar identifiers | Per-workspace resources selected or created during setup |
| Central time across workflows | Consistent per-workspace time-zone handling |
| Student-specific topics and subject rules | Capability-based topics and configurable subjects |
| One personal D1 dataset | Separate databases or fully enforced tenant ownership |
| Access supplied by the current environment | Verified per-customer authorization |
| Browser tasks tied to a computer | Declared local-agent option or supported hosted alternatives |
| Instance-specific schedules | Provisioned jobs with ownership, retries, and cleanup |
| Fixed assistant usage cap | Per-account usage controls and cost limits |
| Private operational notes | Sanitized public setup and separate private operations |

Review the complete checkout and Git history before redistribution. Ignoring local environment files does not remove identifiers from tracked configuration, documents, or historical commits.

A clean template must exclude populated databases, browser sessions, runtime imports, personal screenshots, tokens, private feed URLs, and the existing deployment identity. It must create new resources rather than reuse the original owner's resources.

Choose and document the project's distribution license and preserve applicable third-party notices. This README does not grant rights to provider accounts, licensed textbook content, or other third-party data.

## 20. Build roadmap

| Phase | Deliverable | Completion evidence |
| --- | --- | --- |
| 1. Configuration separation | Move identity, source targets, courses, time zone, and features into workspace configuration | Fresh setup contains none of the original owner's identifiers or data. |
| 2. Role onboarding | Capture responsibilities, goals, existing tools, and preferences | Different roles produce relevant, editable starting configurations. |
| 3. Connector catalog | Record verified capabilities, permissions, and setup states | Suggestions name supported connections or clearly labeled future candidates. |
| 4. Recommendations | Rank useful additions and explain each one | Users can skip suggestions and finish with minimal connections. |
| 5. General modules | Configure modules and assistant topics from capabilities | Users avoid irrelevant student, sales, or project views. |
| 6. Reliable operations | Add scheduling, retries, reconnection, and monitoring | Supported workflows run without the original development session. |
| 7. Distribution pilot | Provision clean private instances | Another person uses only their accounts and information. |
| 8. Shared-service foundations | Enforce tenant ownership and lifecycle operations | Cross-customer reads, writes, jobs, and AI access are blocked. |
| 9. Commercial release | Add measured plans, billing, support, and releases | Paid, limited, and cancelled-account behavior is verified. |

A private-instance pilot can narrow this sequence. Shared-service isolation is mandatory before unrelated customers use one shared application.

## 21. Acceptance criteria

### Onboarding and recommendations

- People can describe unfamiliar or multiple roles.
- Selected tools change recommendations and dashboard modules.
- Suggestions explain usefulness, permissions, and availability.
- Unsupported services are labeled honestly; no bypass is promised.
- Users can skip suggestions and modify setup later.
- Connection completion requires verified account identity and a successful read.

### Assistant

- Topic switching changes context and preserves separate unsent input.
- Temporary chat bodies are not stored as saved history.
- Users can delete one topic or all history, including legacy messages.
- An in-progress reply cannot restore deleted history.
- Unrequested practice is suppressed and requested practice stays on subject.
- Deleting chat does not silently erase or execute independent outputs.

### Synchronization and actions

- Retried imports do not duplicate records.
- Failed or partial reads preserve complete existing data.
- Stale targets and newly introduced conflicts can block calendar requests.
- Provider timeouts do not trigger blind duplicate writes.
- Completion requires provider evidence.
- Email remains unsent without a deliberately implemented, separately authorized future sending capability.

### Distribution

- New instances contain no original-owner credentials, identifiers, or records.
- Jobs and model context use only the intended customer's authorized data.
- Changing a record identifier cannot expose another customer's information.
- Export, deletion, disconnection, and usage limits are tested.
- Customer-facing claims match the release actually available.

## 22. Technical overview

### Existing stack

React, TypeScript, Vinext/Vite, Cloudflare Workers, Cloudflare D1, Drizzle, Zod, and Lucide icons. Deployment uses Sites.

The assistant calls the OpenAI Responses API from server code; the current model is gpt-5-mini. Production credentials are runtime secrets, and local credentials belong in ignored environment files.

Browser-assisted extraction uses supported visible-page automation and the dashboard's WebMCP import tools.

### Checkable files in this course repository

| Path | Responsibility |
| --- | --- |
| src/profile-schema.mjs | Executable Zod profile schema |
| src/config-loader.mjs | Profile loading and role-specific starting configurations |
| scripts/check-clean-setup.mjs | Owner identifier and unsafe setup scan |
| scripts/generate-setups.mjs | Generate four fictional configurations |
| fixtures/profiles/ | Four schema-checked fictional users |
| tests/phase-one.test.mjs | Schema, role and planted-leftover tests |

The private prototype has additional application files and endpoints. They are not included here and are not links to this repository.

### Existing endpoints

| Endpoint | Purpose |
| --- | --- |
| /api/state | Imported records, course snapshots, source health, preferences |
| /api/assistant | Chat, history deletion, drafts, and supported planning actions |
| /api/sync | Validated source ingestion |
| /api/browser-sync | Validated browser-read grade, mail, resource, and learning imports |
| /api/action-queue | Approved calendar-action coordination and verification |
| /api/preferences | Supported preferences |
| /api/refresh | Refresh-request handling |
| /api/sync-guide | Private instance synchronization guidance |

The private hosting gate and request checks must stay in place. These are not public ingestion endpoints or a complete multi-tenant API.

## 23. Development and verification

Use the current [README](../../../README.md) for the commands tested in this course repository. Prototype framework and database commands apply only to its separate private source.

## 24. Known limitations

- One configured private workspace, not general customer accounts.
- Role onboarding, connector recommendations, billing, and general account provisioning are not built.
- Identity, course, time-zone, and source assumptions remain in code/configuration.
- Browser connections depend on local availability, valid sessions, and page structure.
- Kortext supplies section metadata, not a full searchable textbook corpus.
- iPhone text access has not been established.
- Email drafts live in the dashboard, not automatically in Outlook's Drafts folder.
- Calendar writeback needs an authorized worker and provider verification; hourly queues are not instant.
- Phone notification delivery has not been verified end to end.
- Grade forecasts require complete, correct policies and published data.
- Partial-source grade merging needs an implementation improvement.
- AI explanations and reviewed practice can still contain errors.
- General customer export, account deletion, commercial lifecycle, and support systems are incomplete.

Use these boundaries when describing a release. Sell or share the capabilities that release actually provides.

## 26. Provider references

These official references inform future implementation. They do not establish that an integration is already present or approved for a particular organization.

- [Google Workspace consent and scope selection](https://developers.google.com/workspace/guides/configure-oauth-consent)
- [Microsoft Graph permissions](https://learn.microsoft.com/en-us/graph/permissions-reference)
- [Slack OAuth installation](https://docs.slack.dev/authentication/installing-with-oauth/)

Recheck provider requirements, eligibility, and available connection tools when building each connector. Keep implementation evidence separate from future product promises.
