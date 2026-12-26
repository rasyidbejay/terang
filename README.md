# Terang

See what an AI crawler can read on your page.

Many AI crawlers do not run JavaScript. If a page builds its text with scripts, they get an empty page. Terang shows the text that is left, and the whole screen goes dark when there is nothing.

- Paste a page's HTML and see the readable text, in order
- 12 checks, such as headings, structured data and canonical link, each with a fix
- Works in the browser. Nothing is uploaded or saved

Terang is Malay for bright.

## Run it

```sh
npm start
```

There is no build step. Any static file server works.

## Test it

```sh
npm install
npm test
```

## Files

- `analyse.js`: reads the page and runs the checks
- `app.js`: connects the checks to the screen
- `samples.js`: the two sample pages, for a made-up umbrella shop

## Limits

- It reads one page at a time, from pasted HTML
- It does not check speed, robots.txt, links from other sites, or text hidden with CSS
- The 100-word minimum is this tool's own rule, not one set by a search engine
- Passing every check means a page can be read. It does not mean an assistant will quote it
