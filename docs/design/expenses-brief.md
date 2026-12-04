# Brief: /expenses

Status: confirmed 2026-12-03. Made with `/impeccable shape`. No code yet.

Decisions made while shaping:
- The machine field is always shown and optional.
- The list shows the month total plus the last 10 expenses.
- No editing or deleting this sprint.

## 1. Job and who uses it

Riley logs one business expense right after paying for it. Usually that's on her phone, one-handed, in the car or at the counter, sometimes before sunrise. Sometimes it's at the desk at home. This is an **Operate** page: a short form she knows how to use, then a quick look at the last few things she logged.

## 2. What it does, and how we know it worked

- She saves one expense with date, vendor, amount, category, and optionally a machine and a note.
- It works if the amount is exactly what she typed, the new row shows at the top of the list, and the month total goes up by that amount.
- What makes this page VaultRun's: the amount is always typed by her (*Her numbers, her hand*). The machine list is her 14 machines grouped by area, so a repair stays tied to the machine it was for.

## 3. Look and layout

No new look. It uses the Highway Sign tokens already in `src/app/globals.css` and should look right in interstate, brass and impeccable. One column, top to bottom:

- `← Home`
- **Expenses** (title)
- The form
- **Save expense**: full width, at least 56px tall, the only green panel on the page
- Month total: a big Barlow number with "Spent in December" under it
- The last 10 expenses

The page doesn't copy `/cash`'s Tailwind gray and amber classes.

## 4. What's in and what's out

- **In:** a new route `src/app/expenses/` with a page, an action and a loading state. A new `expenses` table and migration. A link from the home dashboard.
- **Out:**
  - Receipt photos: no button, no empty slot, no database column. They come in Sprint 4.
  - Editing and deleting.
  - Totals by category.
  - Any change to `/cash` or the run pages.

## 5. Fields and rules

| Field | Input | Rules |
|---|---|---|
| Date | date input, starts at today (America/New_York) | required, can't be in the future |
| Vendor | text | required, trimmed, 1–80 characters |
| Amount | text box with a decimal keypad, `$` shown before it, **always starts empty** | required, more than $0, at most 2 decimal places, saved as **integer cents**, checked again on the server |
| Category | 4 big tap buttons: Parts · Repairs · Supplies · Fuel | required, **none picked at the start**, no color (colors only mean status) |
| Machine | dropdown grouped by area, starts on "No machine" | optional, always shown |
| Note | text | optional |

## 6. What she sees in each case

- **Saving:** the button turns into "Saving…" and is locked, so she can't save twice.
- **Saved:** a short line, "Saved $42.17 at NAPA". The form clears except the date. The new row is at the top of the list.
- **Error:** a plain message under the field that's wrong, and everything she typed stays put.
- **No expenses yet:** the total shows "$0.00", with the line "No expenses yet. Your latest ones show here."
- **Long text:** long vendor names and notes are cut short in the list, but the amount is always shown in full.
- **List rows:**
  - Line 1: vendor on the left, amount on the right in Barlow, lined up digit by digit.
  - Line 2: category word · date · machine name · note.
  - Rows sit on the panel with no shadow.
- **At the desk:** the same single column, centered, at the same max width as the other forms.

## 7. What else the builder needs to know

- This is the first amount field in the app that takes cents. Every other amount is whole dollars, so build a small, tested helper that turns "$12.5" into 1250 cents.
- Read the Next 16 docs in `node_modules/next/dist/docs/` for form actions and the pending state before writing code.
- **Open (the builder shouldn't decide these alone):**
  - Should Vendor suggest names she has used before?
  - Where does the home link go: next to "Cash at home", or in a new spot?
