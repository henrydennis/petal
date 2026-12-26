# Petal path classifier

Run these commands from the repository root with the Blood toolchain pinned in `package.blood`.

```sh
blood run --release petal.trainer.main -- classify ~/Downloads ~/Library/Caches
blood run --release petal.trainer.main -- classify --file ~/Downloads/installer.dmg
blood run --release petal.trainer.main -- eval
blood run --release petal.trainer.main -- train
blood test src/classify_tests.blood tools/path-classifier
```

`classify` scores the supplied path strings using the embedded model. It never opens those paths. The categories control the chart palette. The separate findings catalog and project checks determine deletion guidance.

`eval` fits the classifier on 80,000 synthetic paths for four epochs, quantizes the weights and reads them back. It reports accuracy on 10,000 generated paths and on the hand-labelled examples, including a separate result for paths absent from training. Both datasets use fictional examples. The generator reserves the hand-labelled names plus about a fifth of the vocabulary for testing. The timing includes feature extraction and prediction with decoded weights.

`train` fits the same model and replaces `src/classify_model.blood`. Rebuild Petal to ship the change. Review the evaluation and tests before committing the generated file. Floating-point rounding can change individual quantized weights across toolchains.

## Format

The Blood constant stores the raw bytes of the sparse PCL3 model. The 12-byte header contains the four magic bytes (`PCL3`), little-endian 16-bit feature version, 8-bit bucket index width, 8-bit class count and little-endian 32-bit floating-point scale. Next are 1,024 10-byte block descriptors (`u64` occupancy mask + `u16` prefix rank) covering all 65,536 buckets, followed by packed 9-byte signed weight rows in `file_kinds()` order for only the non-zero buckets. Inference indexes directly via hardware popcount with zero decoding. The trainer uses the same feature extractor in `src/classify.blood`. Bump the header version and retrain when changing those features or the class order.
