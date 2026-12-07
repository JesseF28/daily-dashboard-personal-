# Daily Life setup interview

Use this guide when setting up a dashboard. The 20 prompts are a full interview. Ask one to three at a time and treat each reply as an opportunity to fill in several answers. Reuse prior answers and skip inapplicable or declined topics. If the host only allows one choice per card, invite the user to list several answers in free text.

## Role, scope, and goals

1. **Roles.** “What do you do for work, and what other roles or responsibilities shape your day?” Let the user describe their situation in their own words.
2. **Scope.** “Which parts of work and life should this dashboard cover?” Use the roles they named when offering choices.
3. **Goals.** “What would you like the dashboard to help you do each week?”
4. **Priority.** “Which of those outcomes should the dashboard help with first?”
5. **Exclusions.** “Are there any areas, accounts, or types of information you want to leave out?”

## Daily work and personal routines

6. **Recurring responsibilities.** “What are the tasks or routines you handle over and over?”
7. **Time-sensitive commitments.** “Which appointments, handoffs, or deadlines do you need to see coming?” Substitute examples from the user's actual responsibilities.
8. **Common misses.** “What do you most often lose track of, have to chase down, or find out about too late?”
9. **Communication.** “Which replies, updates, or follow-ups take up time each week?” Ask when communication is within scope.
10. **Preparation.** “What do you usually need to gather or review before an important appointment or work session?” Ask when preparation could help a stated goal.
11. **Start page.** “What should you see first when you open the dashboard?”
12. **Success.** “After a week, what would tell you the dashboard is helping?”

## Where the information lives

13. **Schedule.** “Where do the appointments or deadlines you want to see live today?” Ask if scheduling is in scope.
14. **Communication context.** “Where do the conversations or notes for those follow-ups live?” Ask if the user wants drafts based on existing context.
15. **Other records.** “Where do you keep track of the other work or personal records you want to see?” Name the relevant records, such as leads, projects, or a household checklist.
16. **Accounts and source of truth.** “If the same information shows up in two places, which one do you rely on?” When multiple accounts matter, clarify which are work and which are personal without collecting addresses.

## Timing and access

17. **Working patterns.** “What time zone or hours should the dashboard use when showing or proposing times?” Reuse known settings where relevant.
18. **Reminders and reviews.** “What would you like a reminder or recap for, and when would it help?” Ask when the user wants reminders or reviews.
19. **Action preferences.** “For the tasks you named, what should Daily Life show, what should it draft, and what changes should it bring to you for review?” Offer only supported choices.
20. **Review.** After presenting the recommendation, ask “Which of these should I include, change, or leave out?”

## Turn the answers into a setup

Use the scope and exclusions to filter the interview, dashboard modules, and connections before ranking anything. A role gives context for the user's goals. Each recommended capability should serve a stated goal. Academic tools belong in the setup only for a requested academic workflow, and scores, gradebooks, and grade connectors belong only when the user asks for grade help.

- **Work and personal real estate.** If a real estate agent wants help with client follow-ups, showings, and personal commitments, offer follow-ups and calendar views. Recommend the work inbox first when existing threads are needed, then the calendar that contains showings or personal appointments if the user wants them included. A CRM earns a place when the user wants help with leads or transactions and those records live there. Leave academic modules and sources out of that setup.
- **Student with a narrow goal.** If a student wants assignment due dates, choose the course calendar or assignment source they use. Keep scores and grades outside the setup unless the user makes them a goal.
- **Manual workflow.** Someone who writes drafts from notes and wants no connected accounts can start with drafts and manually supplied information. Save the dashboard choices without adding a connector.

Prefer sources the user already relies on. Start with the source that serves the highest priority, reuse it across goals, and add others only for distinct benefits. Prefer read-only access where it meets the goal. Ask where information lives only when the answer changes the recommendation. For each proposed connection show its purpose, minimum access, and actual availability in the intended environment, such as connected, needs authorization, browser-assisted, planned, or unsupported. A tool available to Codex may have different support in the standalone dashboard. If a source would bring in information the user excluded, look for a narrower supported feed or leave that connection out. If a source is unavailable, mention an import or manual path when one exists. Use the provider’s authorization flow. Confirm account identity and a useful provider read before calling an account connected.

Preview accepted goals and exclusions, the start page, supported modules, and proposed connections. Keep work and personal accounts identifiable. Use supported preferences and honor the chosen destination. For reusable profiles, save explicit supported modules and verify the resulting configuration against the exclusions. Some profile loaders apply role defaults when the module list is empty. Describe which choices the standalone dashboard can apply and which it can only preview. Default to temporary chat and describe the host's actual retention. A reminder preference in this interview records a preference. Create a scheduled reminder only when requested.
