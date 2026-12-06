# Decisions

## ADR-001
Decision: One genre (classical piano) and one instrument first.
Reason: Mixed data produces messy output; easier to learn and evaluate.

## ADR-002
Decision: Use PyTorch for both LSTM and Transformer.
Reason: Same framework for baseline and upgrade; easy comparison.

## ADR-003
Decision: Token = pitch + duration, not pitch only.
Reason: Pitch-only output has no rhythm and sounds flat.

## ADR-004
Decision: Use temperature sampling, not argmax.
Reason: Argmax loops and repeats; sampling gives variety.

## ADR-005
Decision: No GAN.
Reason: Discrete note sequences are hard for GAN training; LSTM/Transformer are safer.
