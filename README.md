# recipe-page-template

**Live example: [Garlic Butter Mushrooms](https://yoi-studio.github.io/recipe-page-template/recipes/garlic-butter-mushrooms/)**
`https://yoi-studio.github.io/recipe-page-template/recipes/garlic-butter-mushrooms/`

Project homepage: <https://yoi-studio.github.io/recipe-page-template/>

A recipe page that doubles as a phone-friendly cooking checklist. It's plain HTML, CSS and JavaScript, with no build step, and GitHub Pages publishes it from the repository root.

- **For the cook:** open the link and tap ingredients and steps as you go. Ticks are saved on your device, so a refresh or a locked phone doesn't lose your place. **Reset checklist** clears them. **Keep screen on** stops the phone dimming or locking while you cook. On a computer, the ingredients stay in view on the left while you scroll the steps.
- **Paste your own recipe:** on the homepage, paste ingredients and steps (one per line) and tap **Start my checklist**. The pasted text is kept in your browser's `localStorage`. It's never uploaded and never put in the URL, and it can't change the published example.
- **For readers and recipe-saving apps:** the dish name, ingredients, steps, page title and share description are all in the HTML itself, with no JavaScript needed. A schema.org `Recipe` JSON-LD block gives apps a structured copy.
- **No photo needed:** the layout relies on type. It uses system fonts, so text shows on first paint, and on a phone the dish name and first ingredients are visible as soon as the page opens.

## Use this template

1. On GitHub, click **Use this template → Create a new repository**. (If you don't see the button, an owner first needs to tick **Settings → General → Template repository**.) You can also fork or clone the repo.
2. Edit the example recipe, or copy it to make your own (see below).
3. Publish with GitHub Pages (see below). Your recipe will be at
   `https://<owner>.github.io/<repo>/recipes/<recipe-slug>/`.

## What's in the repository

```
index.html                              Homepage: link to the example + "paste your own" form
recipes/garlic-butter-mushrooms/index.html The example recipe (all content is in this one file)
checklist/index.html                    Personal checklist built from pasted text (stays in the browser)
assets/style.css                        All styles (light and dark)
assets/checklist.js                     Tap-to-check, saving and reset for any recipe page
assets/personal.js                      Paste form and personal checklist
assets/favicon.svg                      Icon
scripts/check-recipes.mjs               Checks that a recipe's repeated values match
.github/workflows/check.yml             Runs that check on every push and pull request
.nojekyll                               Tells GitHub Pages to publish the files exactly as they are
```

Every link and asset path is relative, so the site works at a project subpath (`/<repo>/`), on a custom domain, or locally.

## Change the recipe

Each recipe lives in one file: `recipes/<slug>/index.html`. The folder name is the URL. To add a recipe, copy `recipes/garlic-butter-mushrooms/` to a new folder such as `recipes/lemon-rice/`. Then edit the copy and add a link to it in `index.html`.

The visible recipe is in `<body>`. Write ingredients as `<li>` items in the list marked `data-list="ingredients"` and steps as `<li>` items in the list marked `data-list="steps"`. Use one item per ingredient or step, and the checklist picks them up automatically. To make an amount easy to spot, wrap it in `<b>`: `<li><b>2 tbsp</b> olive oil</li>`. The JSON-LD copy stays plain text (`"2 tbsp olive oil"`); the check ignores tags.

### Values that repeat (change them in every place)

Some values are written more than once so that link previews and recipe-saving apps can read them without running JavaScript. In `recipes/<slug>/index.html`:

| Value | Where it appears | All copies must be |
|---|---|---|
| **Dish name** | `<title>`; `<meta property="og:title">`; JSON-LD `"name"`; `<h1 class="recipe-title">` | identical |
| **Share description** | `<meta name="description">`; `<meta property="og:description">`; JSON-LD `"description"` | identical |
| **Page URL** | `<link rel="canonical">`; `<meta property="og:url">`; JSON-LD `"url"` | identical, absolute, ending `/recipes/<slug>/` |
| **Ingredients** | `<li>` items in `data-list="ingredients"`; JSON-LD `"recipeIngredient"` | same text, same order |
| **Steps** | `<li>` items in `data-list="steps"`; JSON-LD `"recipeInstructions"` (each `"text"`) | same text, same order |
| **Servings and times** | `<dl class="recipe-facts">`; JSON-LD `"recipeYield"`, `"prepTime"`, `"cookTime"`, `"totalTime"` (ISO 8601, e.g. `PT20M`) | same meaning |
| **Author** | JSON-LD `"author"` | — |

The page's short summary (`<p class="recipe-summary">`) can be different from the share description.

On the homepage (`index.html`), the example card repeats the dish name, the servings and time, the summary, and the link `recipes/<slug>/`. In a repository you created from this template, also change the GitHub links in the footers of `index.html` and the recipe page.

After editing, run:

```sh
node scripts/check-recipes.mjs
```

It reports any dish name, description, URL, ingredient or step that differs between the page and its metadata. The same check runs in GitHub Actions on every push and pull request. Servings, times and author are not checked, so compare those by eye.

### Checklist behaviour

- Ticks are saved per page, under the key `recipe-checklist:<page path>` in `localStorage`. Copied recipes keep separate ticks without any extra setup.
- Each item is remembered by its text, so if you reword one ingredient, only that item loses its tick.
- Without JavaScript the page is a normal recipe with bullets and numbered steps.
- **Keep screen on** uses the browser's [Screen Wake Lock API](https://developer.mozilla.org/docs/Web/API/Screen_Wake_Lock_API) (iOS Safari 16.4+, Chrome, Edge, Firefox 126+). The switch only appears where the API is available, and it needs HTTPS (GitHub Pages and `localhost` both qualify).
  - The browser releases the lock when you switch tabs or apps. The page takes it again when you come back.
  - The choice lasts for the tab (`sessionStorage`), so a refresh keeps it but a new visit starts with it off.
  - Low power mode can refuse the lock; the switch then turns itself back off.
- At 960px and wider, recipe pages use two columns: the ingredients stay in view on the left while the steps scroll on the right. The `recipe-layout` class on the `<article>` turns this on.

### After changing CSS, JavaScript or the icon

Every link to a file in `assets/` ends in `?v=` plus a fingerprint of that file, for example `style.css?v=f5799e4678`. GitHub Pages lets browsers reuse files for 10 minutes, so without this, someone opening the page right after you publish can get the new HTML with the old stylesheet, and the layout breaks. After editing anything in `assets/`, run:

```sh
node scripts/version-assets.mjs --write
```

It updates the links in every page. GitHub Actions runs it without `--write` and fails if a link is out of date. New pages need no setup: any `href` or `src` that points into `assets/` is picked up.

## Preview locally

Any static file server works. To preview at the same subpath GitHub Pages uses, serve the folder *above* the repository:

```sh
cd ..                          # the folder that contains recipe-page-template/
python3 -m http.server 8000
```

Then open <http://localhost:8000/recipe-page-template/recipes/garlic-butter-mushrooms/>.

For a quick look at the root instead, run `python3 -m http.server 8000` inside the repository and open <http://localhost:8000/>. Opening the files directly (`file://`) also works, but some browsers keep `localStorage` separately for local files.

## Publish on GitHub Pages

1. Push to the default branch (`main`).
2. In the repository, open **Settings → Pages**. Under **Build and deployment**, choose **Deploy from a branch**, pick **`main`** and **`/ (root)`**, then click **Save**.
3. After a minute or two, the site is live at `https://<owner>.github.io/<repo>/`. For this repository, that's:
   - Homepage: <https://yoi-studio.github.io/recipe-page-template/>
   - Recipe: <https://yoi-studio.github.io/recipe-page-template/recipes/garlic-butter-mushrooms/>
4. If your owner or repository name differs, replace `yoi-studio.github.io/recipe-page-template` in each recipe's canonical, `og:url` and JSON-LD `url` (see the table above).

## License

[MIT](LICENSE) © 2026 Yoi Studio. The example recipe, text and icon are original to this repository and covered by the same license.
