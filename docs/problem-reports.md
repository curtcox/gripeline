# Reporting a problem

**Report this problem** beside an error in the editor, or the report buttons under **More**, tell the
people who run the site what went wrong. Nothing is sent until you have seen it and choose to send it.

On a site whose owner takes reports, **Report a problem** shows exactly what would be sent:

- the editor's version, the page's path, your browser, language and screen size
- the last things you did: “opened a diagram”, “opened an example”, “checked a diagram”, “opened
  Apptron”, with the language and the number of problems found
- errors the editor itself showed you, and what you write yourself

Your diagram, the bash made from it, its diagnostics and the link's contents, which hold the diagram,
are left out. A problem found in your source has no report button. Passwords, keys, addresses and
telephone numbers are removed. Read the text before you send it, since the editor can't know which
ordinary words are private.

The report is encrypted on your device and carried by [SubEtha](https://subetha.us/docs/problem-reports).
Only the site's owner, and people and agents they gave a key to, can read it. It is deleted after 30 days
unless the page says otherwise. You need no account. The command line sends nothing.

Elsewhere, including a copy of this editor whose owner takes no reports, the buttons open a longer
form that you can copy, download or file as a GitHub issue. That form can include the diagram, if you
tick it.

## For the owner of a copy

Set `feedback.problemReports` in `web/fragment-kit.config.json` to your own SubEtha topic, its public
key and your site's address, then build the site. The
[Fragment Kit guide](https://github.com/curtcox/Tools-for-pages-with-state-in-URL-fragments/blob/v0.12.0/docs/bug-reports.md)
lists the settings. Without it there is no **Report a problem** button.
