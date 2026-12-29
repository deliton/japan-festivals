# Telling search engines what changed

[IndexNow](https://www.indexnow.org/documentation) lets a site say which of its addresses changed. Bing, Yandex, Naver, Seznam, Yep and Amazon take part and share what they receive. Google does not: it reads the sitemap.

- Every day at 5:40 in Japan, `.github/workflows/indexnow.yml` builds the data of the day before and of now, compares them, and sends the pages of the festivals that differ. A new day of checking alone is not a change. A festival with a new name sends its old address too.
- By hand, the same workflow with **everything** sends all the addresses of the sitemap. IndexNow is for changes, so use it only once, when the site opens on its domain, or after a change to every page.
- `python3 scripts/search/indexnow.py --since "1 day ago" --dry-run` counts the addresses and sends nothing.

Each daily run looks back one day only, so the changes of a day on which it failed are not sent by the next one. After a failure, send them by hand from an up-to-date `main`, with enough days to cover it: `python3 scripts/search/indexnow.py --since "2 days ago"`. It needs no secret.

Nothing is sent while the site does not answer, does not show the key, or asks to stay out of search engines.

The key is the name of the text file in `public/`. It is public on purpose: it only shows that whoever sends the addresses can also write to the site. To change it, rename the file and put the new name inside.
