# Construction birthday invite

A static site with no build step. Guests tap the envelope, the card slides out, and they RSVP. RSVPs are saved to a Google Sheet.

## 1. Party details

Edit `config.js`: name, times, venue, address, RSVP-by date and hosts.

Three places repeat those details and need the same change by hand: the `<title>` and `og:` tags at the top of `index.html` (link previews can't run JavaScript), `party.ics` (the Apple/Outlook calendar file), and `og-image.png` (see below).

Preview it locally with `python3 -m http.server 8000`, then open http://localhost:8000/?to=Test%20Family.
Add `&open` to the URL to skip the envelope.

## 2. Connect RSVPs to a Google Sheet

1. Create a new Google Sheet, for example "Birthday RSVPs".
2. Go to **Extensions → Apps Script**, replace the code with `apps-script/Code.gs`, and save.
3. Go to **Deploy → New deployment**, choose **Web app**, set *Execute as* to **Me** and *Who has access* to **Anyone**, then click Deploy. Approve the permissions prompt.
4. Copy the web app URL (it ends in `/exec`) into `rsvpEndpoint` in `config.js`.

The script creates two tabs on the first submission. `RSVPs` keeps one row per invite link: when a guest resubmits, their row is updated. On the shared link (no `?to=`), rows are keyed by the name typed in. `Log` records every submission and is never overwritten, so if a forwarded link replaces a family's row you can still see their earlier answer there. After 500 submissions the script stops accepting new ones, so nobody can flood the Sheet.

If you change `Code.gs` later, use **Deploy → Manage deployments → Edit → New version** so the URL stays the same.

## 3. Publish on GitHub Pages

```sh
cd ~/birthday-invite
git init && git add . && git commit -m "Birthday invite"
gh repo create birthday-invite --public --source . --push
gh api -X POST repos/{owner}/birthday-invite/pages -f "source[branch]=main" -f "source[path]=/"
```

The site will be at `https://<your-github-user>.github.io/birthday-invite/`.

Pages on a free GitHub plan needs a **public** repo, so the address in `config.js` is visible to anyone who finds the repo. The invite itself shows the address too. If that bothers you, use a private repo on GitHub Pro, or leave the address off and add "Address in your text".

## Link preview image

`og-image.png` is the picture shown when the link is texted. It's a 1200×630 screenshot of `index.html?og`. If you change the name, age or artwork, open that URL in a 1200×630 window and screenshot it again. The `og:` tags in `index.html` point at `https://psycangrun.github.io/birthday-invite/`; update them if the site lives somewhere else.

## 4. Send the invites

Open `https://<your-github-user>.github.io/birthday-invite/links.html`, paste one guest or family per line, and use **Copy message** or **Text it** for each one.
