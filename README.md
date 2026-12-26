# ProofKite

[简体中文](README.zh-CN.md) · English

## 9 + 16 = 25. What changes if you drag one corner?

**[Drag the triangle ↗](https://lttlin.github.io/ProofKite/)**

Pin the **3–4–5** triangle. Make the shorter leg one unit longer. Before looking at the readout, predict the area of the square on the hypotenuse.

<details><summary>Check the prediction</summary>

Both legs now measure 4. The two smaller squares contribute 16 each, so the third square has area **32**. Its side measures √32.

</details>

The other two labs ask what a matrix does to a unit square and what happens to a secant as its two points meet.

![A 3–4–5 triangle with squares of area 9, 16 and 25](docs/preview.png)

<details>
<summary>View the worked example</summary>

![The graph of absolute value at zero beside five pairs of slopes, all −1 on the left and 1 on the right](docs/practice.png)

</details>

## Three things to try

| Lab | Experiment | What to watch |
| --- | --- | --- |
| Geometry | Start with legs 3 and 4. Select **Rearrange** and sweep horizontally over the puzzle. Then set both legs to 5. | Four congruent triangles slide inside a fixed square. The area left over is always a² + b² = c². |
| Linear algebra | Compare **Reflect** with **Collapse**, then drag either column away from the other. | The image of the unit square has area \|det A\|. Its orientation reverses for a negative determinant. Collinear columns give zero area. |
| Calculus | On y = x², set x = 1, h = −0.5 and choose **Bring Q to P**. Repeat from the right. | The secant slope 2x + h tends to 2. At h = 0 only the tangent slope is defined. |

Use touch or a mouse to drag. Use **Tab** to reach a handle, then the arrow keys to move it. Hold **Shift** for larger steps. The sliders and steppers also work when two handles coincide. Zoom in and drag the background to pan, or focus the zoom percentage and use the arrow keys. Press **Escape** to dismiss a dialog or leave the expanded view.

**Reset** restores the current diagram. **Practice** accepts signed decimal answers with a dot or comma. An empty or malformed answer can be edited before grading. Each numeric submission counts once. Close the dialog to explore further, then reopen it to resume. Choose **Try again** after the results to start over.

## Explore a difference quotient from both sides

In Calculus, open **Slopes from both sides** beside the plot (below it on phones). Drag P to choose x. Each row compares the secant slopes for opposite steps of the same size, from |h| = 1 down to 0.01. Select a slope to move Q to x + h and update the h slider. The left column uses negative h.

Try the two **x = 0** examples, both starting at h = −0.1.

- **|x|** gives |h|/h. Every negative h gives −1 and every positive h gives 1. The one-sided limits differ, so there is no derivative at the corner.
- **x³/3** gives h²/3 on both sides. At h = ±0.01 the slope is still positive (≈ 0.000033). The formula shows why the limit is 0. A finite table alone cannot prove differentiability.

Use **Tab** to enter the table, **←/→** to switch sides and **↑/↓** to change the step size. **Home** and **End** jump to the first and last rows. **Esc** closes the table. Choose **h = 0** to bring Q to P without changing x. No cell is selected and the secant is undefined. **Reset** returns to x² and closes the table.

To revisit your starting point, pin a reference before trying an example. Sharing and PNG export use the selected experiment parameters and omit the table.

## Compare two states

Choose **Pin reference** beside PNG (the pushpin on smaller screens). This pauses a moving diagram. Change the experiment and look above the plot for highlighted values. On a narrow screen, read each row from **Current** to **Reference**.

- Pin the 3–4 triangle, then increase a to 4. The area c² changes from 25 to 32 while b² stays at 16.
- Pin **Reflect**, then choose **Collapse**. The determinant changes from −1 to 0 and the square flattens into a segment. A zero matrix gives a point.
- Pin `#mp1/calculus/absolute/0/-0.5`, then set h to 0.5. The secant changes from −1 to 1. The tangent stays undefined on both sides of this comparison.

**Restore** returns to the pinned parameters, puzzle position, grid and view. **Replace** pins the current state instead. **Clear** removes the reference and leaves the diagram as it is. Use **Tab** and **Enter** or **Space** to operate these buttons.

Each lab keeps one reference in memory until you clear it or reload the page. You can reset, load another code, switch labs, change language or change theme without losing it. Codes always contain only the current experiment. A reference appears in a PNG only when you choose **Comparison**.

## Export a classroom diagram

Choose **PNG** beside the chain icon, check the preview, then select **Download PNG**. On narrow screens and in the expanded view, use the download arrow. Opening the preview pauses a moving experiment at its current frame. If you changed the zoom, the preview keeps your view. Select **Show the full diagram** to fit the entire figure without moving the experiment.

For a **side-by-side PNG**, pin a reference, change the experiment, then choose **PNG → Comparison → Download PNG**. The reference is on the left and the current experiment is on the right. Try pinning the corner of |x| at x = 0 and switching to x³/3 to compare an undefined tangent with a horizontal one.

Each diagram keeps its own grid and zoomed view. If either was zoomed, select **Show both diagrams in full** to fit both in the export. This leaves both experiments unchanged. Each time you open the preview it starts with the current diagram alone. Use **Tab** and the arrow keys to switch modes.

The 2560 × 1440 image uses the active language and theme. The single diagram includes these details.

- **Geometry** shows lengths, square areas and the area equation. Midway through a rearrangement it also records the progress and uncovered area.
- **Linear algebra** shows the two columns, signed determinant and area. A singular matrix sends the square to a segment or, for the zero matrix, a point.
- **Calculus** labels P and Q, their coordinates and the slopes. At the corner of |x| the two one-sided slopes appear separately. An undefined line is omitted.

Once the app is loaded, export works offline. The browser draws a fresh diagram using local assets and saves the previewed image. The file contains no editing controls, page address, experiment code, practice answers or scores. No upload is involved. If your mobile browser opens the PNG instead of downloading it, use its image save action.

## Share an experiment

Use the chain icon beside **Reset** to copy the current experiment code. In a second copy of the app, open **Experiment code**, paste it and choose **Open experiment** or press Enter. If clipboard access is blocked, the text stays selected for manual copying.

| Code | What to explore |
| --- | --- |
| `#mp1/geometry/5/5/puzzle/0.5` | Pause the rearrangement halfway with two equal legs. |
| `#mp1/algebra/1/2/0.5/1` | The second column is twice the first. Drag a vector to restore area. |
| `#mp1/calculus/absolute/0/-0.5` | Change the sign of h to compare slopes at the corner. |

You can append a code to an app address, for example [the corner of the absolute value function](http://127.0.0.1:4317/#mp1/calculus/absolute/0/-0.5) on the local development server. Reloading such a link restores its starting values. Codes contain the active mathematical parameters only. They omit the address, language, theme, zoom and practice data. Loading a code fits the diagram to the new screen and preserves current practice progress. The [parser](src/experiment.ts) rejects unknown versions, extra fields and values outside the controls’ ranges or step sizes.

## Language and storage

English, 简体中文, 繁體中文, 日本語, 한국어 and Español are available from the header. On first visit the app checks `navigator.languages` in order, then `navigator.language`. Chinese script tags take priority over region tags. TW, HK and MO select Traditional Chinese when no script is given. Other Chinese regions default to Simplified Chinese. Unsupported preferences and missing strings fall back to English.

Language and theme choices are saved in local storage when available. Changing the language keeps the active diagram, parameters and practice progress. Select **Follow browser** to remove the saved language and follow browser changes again. Your theme stays as you set it. Reloading starts fresh exercises. The app has no analytics or remote data store.

## Run all three labs locally

Use Node.js 22.18+ and npm. The app uses TypeScript, SVG and Vite. All lessons, diagrams and fonts are served locally. No account, server API or key is required.

```sh
npm ci
npm run dev
```

Open [127.0.0.1:4317](http://127.0.0.1:4317). To try the production build, stop the development server, run `npm run build` and then `npm run preview`. The static output is in `dist/`. Both servers bind to loopback and use the same port.

## Test and contribute

```sh
npm run check
npm run build
npx playwright install chromium
npm run test:e2e
```

With Chrome already installed, use `PW_CHANNEL=chrome npm run test:e2e` on macOS or Linux instead of downloading Chromium. Browser tests start a local server if needed. Leave port 4317 free or run this project there.

- `npm run check` checks formatting, types, math, grading and translations. `npm run format` formats the code.
- [Math functions](src/math.ts) are independent of the browser. [Drawing modules](src/labs/) use the same values as the controls. The unit tests check triangle separation at every puzzle step, all selectable matrices and both sides of the derivative limit.
- Each language has its own [JSON file](src/locales/). Match the keys and placeholders in [English](src/locales/en.json). Keep translations as plain text. When adding a language, register its name, dictionary and detection rules in [i18n.ts](src/i18n.ts), then test a narrow layout and the practice flow.
- [Export tests](tests/png.spec.ts) save real downloads to the ignored test output directory. They check image dimensions, colors, privacy, offline use, mobile layouts and error recovery. Run them alone with `npm run test:e2e -- tests/png.spec.ts`.
- Browser tests use Chromium, including simulated touch input. Physical devices and other engines need separate checks.

The first release uses integer legs from 1 to 8 and matrix entries from −2 to 2 in steps of 0.5. Calculus covers x², x³/3 and |x| with x and h in [−1.5, 1.5]. Values usually use up to three decimal places. Slopes below 0.01 in magnitude use up to six, and y-coordinates below 0.001 in magnitude use up to nine to keep small changes visible.

## License

[MIT](LICENSE) © 2026 MathPlayground contributors. Manrope is bundled under the [SIL Open Font License 1.1](public/Manrope-OFL.txt).

---

[Field guide](https://lttlin.github.io/tools/proofkite/) · [Other projects](https://lttlin.github.io/)
