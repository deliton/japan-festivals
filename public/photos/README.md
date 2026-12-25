# Light copies of photos

The website and the app load these files instead of the ones on Wikimedia Commons, so a page opens faster and Wikimedia does not see who visits it.

They are not covered by the [licence of the code](../../LICENSE). Each belongs to its author and keeps its own licence. The row with the same `id` in `data/media/images/<prefecture>/` names the author, the licence and the page it came from. Every page that shows a photo shows that credit too.

- `27/271270001-640.webp` is for cards and phones, `27/271270001-1280.webp` for the gallery: prefecture, `id` of the row, width. A photo that was smaller keeps its own size, under the same names.
- `27/271270001-1920.webp` exists only for the photos that fill a computer screen on the landing pages: `python3 scripts/media/copies.py 27 --wide 271270001`.
- They were made smaller and saved as WebP. Nothing was cropped.
- `python3 scripts/media/copies.py 27` makes them, and `scripts/quality/photos.py` refuses a file with no row, with no open licence, made from another page than its row credits, of another size than the list says, damaged, or over 300 KB. A picture too heavy for that limit is made narrower than its name says. Do not save a file here by hand.
- A photo of a festival weighs about 195 KB in its two sizes. A photo of a shrine, a temple or a park gets only the small one, about 50 KB, and `data/media/copies` marks it `small`. The ones made before that rule, in Osaka and Hyogo, keep both until they are made again.
- A photo whose terms do not let us pass on a copy never comes here. Its row keeps the address on the site of its owner.

## When an owner asks us to take one out

`python3 scripts/media/take_down.py <id>` deletes the row and all its files, and the photo does not come back. Push that, and the website stops showing it. A browser that opened it before may keep it for up to 7 days.

The history of the repository still holds the old files. When the owner wants them gone from there as well:

1. In a fresh clone, run `git filter-repo --invert-paths --path public/photos/27/271270001-640.webp --path public/photos/27/271270001-1280.webp --path public/photos/27/271270001-1920.webp`.
2. Push every branch and tag with `--force`. Protection of `main` has to be off for that moment, and everybody clones again afterwards.
3. Ask GitHub Support to clear its cached views and the old pull requests that show the file. Forks keep their own copy.
