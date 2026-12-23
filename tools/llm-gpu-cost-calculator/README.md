# LLM GPU Cost Calculator

> Live: https://tools.stackfreeks.com/tools/llm-gpu-cost-calculator/

See when renting a GPU beats paying for an LLM API, and when it never does.

## Features

- Draws the stepped GPU bill (one more copy at a time) against the API line, and shades where the GPU wins
- Counts how many copies and GPUs the volume needs, and how much of the bill pays for idle time
- Says so when the API stays cheaper at any volume
- Checks that the model files and one request fit in GPU memory
- Gives no answer when a request is longer than the model or the API accepts
- Estimates the speed from NVIDIA's public tests of the same model and GPU, shows the error (±15%, or ±55% with fewer than 8 tests), and asks for a measured speed outside the tested sizes
- Says "too close" when the cheaper side changes inside that error
- Copies `vllm serve` + `vllm bench serve` commands for the chosen model and request size
- Prices come from official pages, with the date read shown (last read 2026-12-23)
- EN / KO

## Formulas

- GPU seconds per request = a x input + b x output + c x output x (input + output / 2), with a, b, c >= 0 fitted per model and GPU (`FIT`)
- Copies = ceil(requests / (requests per second of one copy x fullness x seconds rented))
- GPU bill = copies x GPUs per copy x $/hr x hours a day x 365 / 12
- API bill = requests x (input tokens x $in + output tokens x $out) / 1M
- Break-even = bill of one copy / API price of one request, valid only below what that copy can carry

## Updating prices and speeds

Edit `GPUS`, `MODELS`, `APIS` and `TESTS` in `index.html`, refit `FIT` when `TESTS` changes (non-negative least squares on the relative error), the source table and FAQ, and the dates.

## Tech Stack

- Pure HTML/CSS/JavaScript
- No build tools, no dependencies
- Deployed on Cloudflare Pages

## Part of StackFreeks Tools

[tools.stackfreeks.com](https://tools.stackfreeks.com)
