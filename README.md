# BranchLens

![Engine](https://img.shields.io/badge/JavaScript-Browser-126459) · [Run from a terminal](#run-from-a-terminal) · [Animated walkthrough](#local-walkthrough)

Fit a decision tree to two features, inspect the learned regions and follow a prediction from the root to a leaf.

![BranchLens plotting 24 synthetic readings with four leaves, a class B probe and 87.5 percent leave-one-out accuracy](./preview.png)

**[Download app ZIP](https://github.com/bini804/BranchLens/archive/refs/heads/main.zip)** · [Full-size preview](./preview.png) · [Tests](./test.cjs)

Extract the ZIP and open `index.html` in a modern browser. Everything runs locally.

## Try it

1. The example classifies heat 72 and vibration 58 as B. All nine readings in the selected leaf are B. Move heat to 10 and observe the prediction change to A.
2. Tap the decision map to move the probe. Open **Learned rules** to see the thresholds for every region.
3. Check the validation table. The model gets 21 of 24 held-out examples right, missing rows 8, 19 and 23. Reduce the maximum depth to 1 and compare.
4. Paste 3–120 lines of `heat,vibration,class`. Both features must be in the range 0–100 and labels must be A or B. Train again to apply edits.

## How the tree learns

At each node, the algorithm sorts the observations along both axes. It evaluates distinct adjacent values using running class counts and chooses the split with the largest weighted Gini impurity reduction. Ties favor the first axis, then the lower threshold. Splits stop at the depth limit, a pure leaf, insufficient examples or no positive improvement. Class ties favor A.

Leave-one-out evaluation rebuilds a tree for each omitted row and predicts that row. With n examples and maximum depth d, training costs O(d n log n) and the audit costs O(d n² log n). The leaf share is the training proportion for the predicted class. It does not estimate calibrated confidence. The readings are synthetic and have no physical units.

## Development

Run `node --test test.cjs` with Node.js 20+. Tests cover both features, boundary decisions, ties in feature values, stopping rules and validation. The algorithm is in `engine.js`. The SVG map and controls are in `app.js`. Export includes the training rows, tree, validation results and current probe.

## Local walkthrough

![Animated walkthrough of BranchLens showing decision path with synthetic data](./tour.gif)

[Open the second screenshot](./example.png)

### Run from a terminal

Use Git and Python 3.10 or newer. Python serves the static files on your computer. The calculations run in your browser. On Windows you can replace `python` with `py`.

```sh
git clone https://github.com/bini804/BranchLens.git
cd BranchLens
python -m http.server 8180 --bind 127.0.0.1
```

Visit [localhost on port 8180](http://127.0.0.1:8180/). Stop the server with Ctrl+C. With Node.js 20 or newer, run the tests from the same folder.

```sh
node --test test.cjs
```

### Architecture

```mermaid
flowchart LR
    A["Training points"] --> B["Decision tree fit"]
    B --> C["Decision path"]
```

