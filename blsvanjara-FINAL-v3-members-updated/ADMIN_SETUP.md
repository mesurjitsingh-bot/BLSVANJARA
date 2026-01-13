# Photo Gallery & Members Admin (No-Code Updates)

This site includes an **Admin panel** so one authorized person can update the **Gallery photos** and **Members list**
without editing code.

## One-time Netlify setup (required)

1. In Netlify, open your site.
2. Go to **Site configuration → Identity** and **Enable Identity**.
3. Under Identity, enable **Git Gateway**.
4. Under Identity → **Registration**, set it to **Invite only** (recommended).
5. Invite the person who should manage uploads (they will receive an email and create a password).

## Use the Admin panel

- Open: `/admin/` on your website.
- Log in with the invited account.
- Update **Gallery**:
  - Add/Remove photos
  - Upload new images (stored in `assets/gallery`)
  - Optional captions
- Update **Members**:
  - Maintain the “Five Singhs” list
  - Maintain the “Other Members” list
  - Avoid duplicates between the two lists

When you click **Publish**, Netlify will automatically commit the changes and redeploy the site.

## Notes

- New gallery photos will automatically appear in the Gallery section.
- July RSVP submissions are stored in **Netlify Forms** (Site dashboard → Forms).
