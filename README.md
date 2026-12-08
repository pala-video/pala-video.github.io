# PALA: Physics First, Aesthetics Later

Project page for **Physics First, Aesthetics Later: Efficient Inference-Time Reward Alignment for Video Generation**.

**Live page: <https://pala-video.github.io>** · **Paper: [arXiv:2612.11706](https://arxiv.org/abs/2612.11706)**

[Zixiang Zhao](https://zhaozixiang1228.github.io/)<sup>1</sup>,
[Yanfei Gong](https://woodlingbombardier-dev.github.io/)<sup>2</sup>,
[Hyojun Go](https://gohyojun15.github.io/)<sup>1</sup>,
[Ping Liu](https://person.zju.edu.cn/en/liuping)<sup>2</sup>,
[Konrad Schindler](https://scholar.google.com/citations?user=FZuNgqIAAAAJ&hl=en&oi=ao)<sup>1</sup>

<sup>1</sup>ETH Zürich &nbsp; <sup>2</sup>Zhejiang University

PALA (Physics-first, Aesthetics-Later Alignment) reallocates inference compute
across the denoising stages of a frozen video generator. Many independent
trajectories are ranked and pruned early by a physics reward; only the survivor
is then refined by late aesthetic gradient guidance. Both rewards are read
directly from noisy latents, and the video is decoded once, at the end.

![Overview of PALA: physics-first adaptive pruning of N trajectories to one survivor, aesthetics-later gradient guidance of the survivor, and the stitched physics and aesthetic reward models that read noisy latents](static/images/fig_method.svg)

## This repository

A static site with no build step.

| Path | Contents |
|---|---|
| `index.html` | The page |
| `static/css`, `static/js` | Styles and scripts. The paper and code links and the benchmark numbers behind the charts and the table are in `static/js/data.js` |
| `static/images`, `static/fonts` | Figures, logos and fonts |
| `static/videos` | The overview film and the physics and aesthetics comparison clips |

## Citation

```bibtex
@article{zhao2026pala,
  title   = {Physics First, Aesthetics Later: Efficient Inference-Time
             Reward Alignment for Video Generation},
  author  = {Zhao, Zixiang and Gong, Yanfei and Go, Hyojun and
             Liu, Ping and Schindler, Konrad},
  journal = {arXiv preprint arXiv:2612.11706},
  year    = {2026}
}
```
